import {
  EnzymeKineticsParameters,
  KineticsCurvePoint,
  KineticsSummary,
} from '@/src/types/biolab';

export interface EnzymeProfile {
  id: string;
  name: string;
  ecNumber: string;
  substrateName: string;
  productName: string;
  optimalTempC: number;
  optimalPh: number;
  defaultKmMm: number;
  kcatFactor: number; // Vmax per nM enzyme (µM/min per nM)
  description: string;
}

export const ENZYME_PROFILES: EnzymeProfile[] = [
  {
    id: 'beta-gal',
    name: 'β-Galactosidase',
    ecNumber: 'EC 3.2.1.23',
    substrateName: 'ONPG (o-Nitrophenyl-β-D-galactoside)',
    productName: 'o-Nitrophenol (yellow, 420 nm)',
    optimalTempC: 37,
    optimalPh: 7.3,
    defaultKmMm: 1.2,
    kcatFactor: 1.6,
    description:
      'Hydrolyzes β-galactoside bonds; widely assayed spectrophotometrically at 420 nm in molecular biology and lac operon studies.',
  },
  {
    id: 'alk-phos',
    name: 'Alkaline Phosphatase',
    ecNumber: 'EC 3.1.3.1',
    substrateName: 'pNPP (p-Nitrophenyl phosphate)',
    productName: 'p-Nitrophenol (405 nm)',
    optimalTempC: 40,
    optimalPh: 9.2,
    defaultKmMm: 0.85,
    kcatFactor: 1.9,
    description:
      'Removes 5′-phosphate groups from nucleic acids and nucleotides under alkaline buffer conditions.',
  },
  {
    id: 'catalase',
    name: 'Catalase',
    ecNumber: 'EC 1.11.1.6',
    substrateName: 'Hydrogen Peroxide (H₂O₂)',
    productName: 'H₂O + ½ O₂',
    optimalTempC: 35,
    optimalPh: 7.0,
    defaultKmMm: 4.5,
    kcatFactor: 2.8,
    description:
      'Rapidly decomposes cytotoxic hydrogen peroxide into water and oxygen; exhibits high turnover across neutral pH.',
  },
];

export function computeThermalFactor(tempC: number, optimalTempC: number): number {
  // Q10-like rise below optimum, steep cooperative denaturation above optimum
  if (tempC <= optimalTempC) {
    const diff = optimalTempC - tempC;
    return Math.max(0.12, Math.exp(-0.0028 * diff * diff));
  }
  const excess = tempC - optimalTempC;
  return Math.max(0.02, Math.exp(-0.018 * excess * excess));
}

export function computePhFactor(pH: number, optimalPh: number): number {
  const diff = pH - optimalPh;
  // Bell-shaped active-site ionization profile
  return Math.max(0.04, Math.exp(-0.42 * diff * diff));
}

export function computeKinetics(
  params: EnzymeKineticsParameters,
  profile: EnzymeProfile,
): {
  summary: KineticsSummary;
  curve: KineticsCurvePoint[];
} {
  const thermalActivityFactor = computeThermalFactor(
    params.temperatureC,
    profile.optimalTempC,
  );
  const phActivityFactor = computePhFactor(params.pH, profile.optimalPh);

  // Effective uninhibited Vmax scales linearly with [E] and environmental activity
  const effectiveVmax =
    params.enzymeConcNm *
    params.baseVmaxPerNm *
    thermalActivityFactor *
    phActivityFactor;

  const baseKm = params.baseKmMm;
  const alpha =
    params.inhibitionType === 'none'
      ? 1
      : 1 + Math.max(0, params.inhibitorConcMm) / Math.max(0.05, params.kiMm);

  let apparentVmax = effectiveVmax;
  let apparentKm = baseKm;
  let inhibitionNote =
    'No inhibitor present. Reaction follows classic uninhibited Michaelis–Menten hyperbola.';

  if (params.inhibitionType === 'competitive') {
    apparentKm = baseKm * alpha;
    apparentVmax = effectiveVmax;
    inhibitionNote = `Competitive inhibition (α = ${alpha.toFixed(2)}): Inhibitor competes for the active site, increasing apparent Km from ${baseKm.toFixed(2)} to ${apparentKm.toFixed(2)} mM while true Vmax remains ${apparentVmax.toFixed(1)} µM/min.`;
  } else if (params.inhibitionType === 'noncompetitive') {
    apparentVmax = effectiveVmax / alpha;
    apparentKm = baseKm;
    inhibitionNote = `Pure noncompetitive inhibition (α = ${alpha.toFixed(2)}): Inhibitor binds an allosteric site equally on E and ES, lowering apparent Vmax to ${apparentVmax.toFixed(1)} µM/min while Km remains ${apparentKm.toFixed(2)} mM.`;
  } else if (params.inhibitionType === 'uncompetitive') {
    apparentVmax = effectiveVmax / alpha;
    apparentKm = baseKm / alpha;
    inhibitionNote = `Uncompetitive inhibition (α = ${alpha.toFixed(2)}): Inhibitor binds exclusively to the ES complex, decreasing both apparent Vmax (${apparentVmax.toFixed(1)} µM/min) and apparent Km (${apparentKm.toFixed(2)} mM) proportionally.`;
  }

  const velocityAt = (s: number, vmax: number, km: number) =>
    s <= 0 ? 0 : (vmax * s) / (km + s);

  const currentVelocity = velocityAt(
    params.substrateConcMm,
    apparentVmax,
    apparentKm,
  );

  const maxSubstratePlot = Math.max(15, Math.ceil(baseKm * 8));
  const steps = 30;
  const curve: KineticsCurvePoint[] = [];

  for (let i = 0; i <= steps; i++) {
    const s = Number(((i / steps) * maxSubstratePlot).toFixed(2));
    const vBase = velocityAt(s, effectiveVmax, baseKm);
    const vCond = velocityAt(s, apparentVmax, apparentKm);
    curve.push({
      substrateMm: s,
      velocityBaseline: Number(vBase.toFixed(3)),
      velocityCondition: Number(vCond.toFixed(3)),
      invSubstrate: s >= 0.4 ? Number((1 / s).toFixed(3)) : null,
      invVelocityBaseline:
        s >= 0.4 && vBase > 0.01 ? Number((1 / vBase).toFixed(4)) : null,
      invVelocityCondition:
        s >= 0.4 && vCond > 0.01 ? Number((1 / vCond).toFixed(4)) : null,
    });
  }

  return {
    summary: {
      effectiveVmax,
      apparentVmax,
      apparentKm,
      currentVelocity,
      thermalActivityFactor,
      phActivityFactor,
      saturationFraction:
        apparentVmax > 0 ? Math.min(1, currentVelocity / apparentVmax) : 0,
      catalyticEfficiency: apparentKm > 0 ? apparentVmax / apparentKm : 0,
      inhibitionNote,
    },
    curve,
  };
}
