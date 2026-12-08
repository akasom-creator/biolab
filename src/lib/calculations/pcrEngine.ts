import { PcrCyclePoint, PcrParameters } from '@/src/types/biolab';

export interface PcrTemplate {
  id: string;
  name: string;
  organism: string;
  ampliconLengthBp: number;
  forwardPrimer: string;
  reversePrimer: string;
  gcContentPercent: number;
  description: string;
}

export const PCR_TEMPLATES: PcrTemplate[] = [
  {
    id: 'hbb-exon1',
    name: 'Human β-Globin (HBB) Exon 1',
    organism: 'Homo sapiens',
    ampliconLengthBp: 480,
    forwardPrimer: 'ACACAACTGTGTTCACTAGC',
    reversePrimer: 'CAACTTCATCCACGTTCACC',
    gcContentPercent: 51.2,
    description:
      'Diagnostic PCR target spanning codon 6 of the β-globin gene; standard educational control for human genetic screening.',
  },
  {
    id: '16s-rrna',
    name: 'Bacterial 16S rRNA V3–V4 Region',
    organism: 'Escherichia coli K-12',
    ampliconLengthBp: 465,
    forwardPrimer: 'CCTACGGGNGGCWGCAG'.replace('N', 'A').replace('W', 'A'),
    reversePrimer: 'GACTACHVGGGTATCTAATCC'.replace('H', 'A').replace('V', 'G'),
    gcContentPercent: 54.8,
    description:
      'Conserved prokaryotic ribosomal RNA marker widely used in microbial taxonomy and microbiome sequencing workflows.',
  },
  {
    id: 'egfp-orf',
    name: 'Enhanced GFP Coding Region',
    organism: 'Aequorea victoria (engineered)',
    ampliconLengthBp: 717,
    forwardPrimer: 'ATGGTGAGCAAGGGCGAGG',
    reversePrimer: 'TTACTTGTACAGCTCGTCC',
    gcContentPercent: 58.4,
    description:
      'Fluorescent reporter transgene commonly amplified for cloning verification and plasmid insert screening.',
  },
];

/**
 * Wallace rule for short oligonucleotides (14–24 nt): Tm = 2*(A+T) + 4*(G+C)
 */
export function calculatePrimerTm(primerSeq: string): number {
  const clean = primerSeq.toUpperCase().replace(/[^ATGC]/g, '');
  let at = 0;
  let gc = 0;
  for (const base of clean) {
    if (base === 'A' || base === 'T') at++;
    else if (base === 'G' || base === 'C') gc++;
  }
  return 2 * at + 4 * gc;
}

export function getRecommendedAnnealingTemp(template: PcrTemplate): number {
  const tmFwd = calculatePrimerTm(template.forwardPrimer);
  const tmRev = calculatePrimerTm(template.reversePrimer);
  const minTm = Math.min(tmFwd, tmRev);
  return Math.round(minTm - 4);
}

export interface PcrSimulationResult {
  points: PcrCyclePoint[];
  finalIdealCopies: number;
  finalRealisticCopies: number;
  effectiveEfficiency: number;
  recommendedAnnealingC: number;
  estimatedMassNg: number;
  specificityAssessment: 'Optimal' | 'Suboptimal (Low Stringency)' | 'Inefficient (High Temp)';
  interpretationNote: string;
}

export function simulatePcr(
  params: PcrParameters,
  template: PcrTemplate,
): PcrSimulationResult {
  const tmFwd = calculatePrimerTm(template.forwardPrimer);
  const tmRev = calculatePrimerTm(template.reversePrimer);
  const minTm = Math.min(tmFwd, tmRev);
  const recommendedAnnealingC = Math.round(minTm - 4);

  // Compute physical efficiency modifier based on thermal profile
  const annealingDelta = params.annealingTempC - recommendedAnnealingC;
  let thermalModifier = 1.0;
  let specificityAssessment: PcrSimulationResult['specificityAssessment'] = 'Optimal';

  if (annealingDelta > 4) {
    // Too hot: primers fail to hybridize stably
    thermalModifier *= Math.max(0.1, Math.exp(-0.18 * (annealingDelta - 4)));
    specificityAssessment = 'Inefficient (High Temp)';
  } else if (annealingDelta < -6) {
    // Too cold: non-specific priming lowers target efficiency slightly
    thermalModifier *= 0.88;
    specificityAssessment = 'Suboptimal (Low Stringency)';
  }

  // Denaturation completeness (<92°C leaves dsDNA partially unmelted)
  if (params.denaturationTempC < 92) {
    thermalModifier *= Math.max(0.2, 1 - (92 - params.denaturationTempC) * 0.14);
  }

  // Extension rate penalty away from Taq optimum (~72°C)
  const extDelta = Math.abs(params.extensionTempC - 72);
  if (extDelta > 4) {
    thermalModifier *= Math.max(0.55, 1 - (extDelta - 4) * 0.05);
  }

  const baseEfficiency = Math.max(0.05, Math.min(1.0, params.efficiency * thermalModifier));

  // Realistic reagent exhaustion ceiling (~10^12 copies in a 25 uL PCR reaction)
  const plateauCap = params.initialCopies * Math.pow(2, 30);

  const points: PcrCyclePoint[] = [];
  let realisticCurrent = params.initialCopies;

  for (let c = 0; c <= params.cycles; c++) {
    const idealCopies = params.initialCopies * Math.pow(2, c);
    if (c > 0) {
      // Logistic decay of per-cycle efficiency as dNTPs/primers deplete
      const saturationRatio = Math.min(1, realisticCurrent / plateauCap);
      const cycleEff = baseEfficiency * (1 - 0.88 * saturationRatio);
      realisticCurrent = realisticCurrent * (1 + Math.max(0, cycleEff));
    }

    let phaseNote = 'Initial template';
    if (c > 0 && c <= 10) phaseNote = 'Early geometric phase';
    else if (c > 10 && c <= 26) phaseNote = 'Exponential amplification';
    else if (c > 26) phaseNote = 'Reagent-limited plateau phase';

    points.push({
      cycle: c,
      idealCopies,
      actualCopies: realisticCurrent,
      log10Ideal: Math.log10(Math.max(1, idealCopies)),
      log10Actual: Math.log10(Math.max(1, realisticCurrent)),
      phaseNote,
    });
  }

  const last = points[points.length - 1];
  const activeCopies = params.useIdealModel ? last.idealCopies : last.actualCopies;

  // Mass (ng) = (copies * bp * 650 g/mol) / (6.022e23) * 1e9
  const estimatedMassNg =
    (activeCopies * template.ampliconLengthBp * 650) / 6.02214076e23 * 1e9;

  let interpretationNote = `At ${params.annealingTempC}°C annealing (recommended ${recommendedAnnealingC}°C for ${template.name}), effective per-cycle efficiency is ${(baseEfficiency * 100).toFixed(1)}%.`;
  if (params.cycles >= 30 && !params.useIdealModel) {
    interpretationNote +=
      ' Beyond ~28–30 cycles, dNTP depletion, primer exhaustion, and polymerase inactivation cause the curve to plateau rather than follow N = N₀ × 2ⁿ indefinitely.';
  } else if (specificityAssessment === 'Inefficient (High Temp)') {
    interpretationNote +=
      ' Annealing temperature exceeds primer Tm, destabilizing primer-template duplexes and sharply reducing amplicon yield.';
  } else if (specificityAssessment === 'Suboptimal (Low Stringency)') {
    interpretationNote +=
      ' Low annealing temperature increases risk of off-target primer binding and non-specific bands.';
  }

  return {
    points,
    finalIdealCopies: last.idealCopies,
    finalRealisticCopies: last.actualCopies,
    effectiveEfficiency: baseEfficiency,
    recommendedAnnealingC,
    estimatedMassNg,
    specificityAssessment,
    interpretationNote,
  };
}
