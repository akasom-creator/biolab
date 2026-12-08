import {
  CleavageSite,
  DnaFragment,
  DnaProbe,
  DnaSample,
  ElectrophoresisConditions,
  RestrictionEnzyme,
} from '@/src/types/biolab';

export const RESTRICTION_ENZYMES: RestrictionEnzyme[] = [
  {
    id: 'ecori',
    name: 'EcoRI',
    sourceOrganism: 'Escherichia coli RY13',
    recognitionSequence: 'GAATTC',
    cutOffsetTop: 1, // G|AATTC
    cutOffsetBottom: 5, // CTTAA|G
    overhangType: '5-prime sticky',
    optimalTempC: 37,
    bufferSystem: 'Buffer H (high salt, pH 7.5)',
  },
  {
    id: 'hindiii',
    name: 'HindIII',
    sourceOrganism: 'Haemophilus influenzae Rd',
    recognitionSequence: 'AAGCTT',
    cutOffsetTop: 1, // A|AGCTT
    cutOffsetBottom: 5, // TTCGA|A
    overhangType: '5-prime sticky',
    optimalTempC: 37,
    bufferSystem: 'Buffer E (medium salt, pH 7.5)',
  },
  {
    id: 'bamhi',
    name: 'BamHI',
    sourceOrganism: 'Bacillus amyloliquefaciens H',
    recognitionSequence: 'GGATCC',
    cutOffsetTop: 1, // G|GATCC
    cutOffsetBottom: 5, // CCTAG|G
    overhangType: '5-prime sticky',
    optimalTempC: 37,
    bufferSystem: 'Buffer K (100 mM KCl, pH 8.5)',
  },
  {
    id: 'ecorv',
    name: 'EcoRV',
    sourceOrganism: 'Escherichia coli J62',
    recognitionSequence: 'GATATC',
    cutOffsetTop: 3, // GAT|ATC
    cutOffsetBottom: 3, // CTA|TAG
    overhangType: 'blunt',
    optimalTempC: 37,
    bufferSystem: 'Buffer B (10 mM MgCl2, pH 7.9)',
  },
];

// Educational DNA sequences engineered with authentic recognition motifs and probe target regions.
// Each nucleotide represents 25 bp in the scaled agarose gel mobility model so fragment sizes fall within 300–6,000 bp.
export const DNA_SAMPLES: DnaSample[] = [
  {
    id: 'sample-a',
    label: 'Sample A (Reference Locus)',
    organism: 'Educational Model Locus α',
    locus: 'Chr7-RFLP Model Segment',
    description:
      'Reference allele carrying two EcoRI sites, one HindIII site, one BamHI site, and the Probe α target motif.',
    scaleBpFactor: 25,
    sequence:
      'ATGCGATCGTAGCTAGCGAATTCATGCTAGCTAGCATGCATGCATGCGATCGATCGTAGCTAGCTAGCATGCATGCCATGACTAGCTAGCTAGCGAATTCGCTAGCTAGCATGCAAGCTTGCATGCATGCATGGATCCATGCATCGATCGATCGATCGATATCGTAGCTAGCTAGCATGCATCGATCGATCG',
  },
  {
    id: 'sample-b',
    label: 'Sample B (SNV Polymorphism)',
    organism: 'Educational Model Locus α (Variant)',
    locus: 'Chr7-RFLP Model Segment',
    description:
      'Carries a single-nucleotide point mutation (G→A) that abolishes the first EcoRI site, yielding a merged higher-MW fragment.',
    scaleBpFactor: 25,
    sequence:
      'ATGCGATCGTAGCTAGCAAATTCATGCTAGCTAGCATGCATGCATGCGATCGATCGTAGCTAGCTAGCATGCATGCCATGACTAGCTAGCTAGCGAATTCGCTAGCTAGCATGCAAGCTTGCATGCATGCATGGATCCATGCATCGATCGATCGATCGATATCGTAGCTAGCTAGCATGCATCGATCGATCG',
  },
  {
    id: 'sample-c',
    label: 'Sample C (Insertion Variant)',
    organism: 'Educational Model Locus β',
    locus: 'Chr7-RFLP Insertion Variant',
    description:
      'Contains a 36 nt (900 bp scaled) tandem insertion near the Probe α region plus an extra BamHI recognition motif.',
    scaleBpFactor: 25,
    sequence:
      'ATGCGATCGTAGCTAGCGAATTCATGCTAGCTAGCATGCATGCATGCGATCGATCGTAGCTAGCTAGCATGCATGCCATGACCGTACGTACGTACGTAATGCATGCGATCGATCGCTAGCTAGCTAGCGAATTCGCTAGCTAGCATGCAAGCTTGCATGCATGCATGGATCCATGCATGGATCCCGATATCGTAGCTAGCATCG',
  },
  {
    id: 'sample-d',
    label: 'Sample D (Match Control)',
    organism: 'Educational Model Locus α (Duplicate)',
    locus: 'Chr7-RFLP Model Segment',
    description:
      'Identical restriction profile to Sample A; serves as a positive concordance control across EcoRI, HindIII, and BamHI.',
    scaleBpFactor: 25,
    sequence:
      'ATGCGATCGTAGCTAGCGAATTCATGCTAGCTAGCATGCATGCATGCGATCGATCGTAGCTAGCTAGCATGCATGCCATGACTAGCTAGCTAGCGAATTCGCTAGCTAGCATGCAAGCTTGCATGCATGCATGGATCCATGCATCGATCGATCGATCGATATCGTAGCTAGCTAGCATGCATCGATCGATCG',
  },
];

export const DNA_PROBES: DnaProbe[] = [
  {
    id: 'probe-alpha',
    name: 'Probe α (VNTR Core Region)',
    targetDescription:
      '12-nt labeled oligonucleotide complementary to the 5′-ATGCATGCCATG-3′ locus near the central EcoRI cleavage region.',
    // Sense target in template: ATGCATGCCATG -> Probe antisense (5'->3'): CATGGCATGCAT
    sequence: 'CATGGCATGCAT',
    labelType: 'Chemiluminescent Digoxigenin (DIG)',
    emissionColor: '#06B6D4',
  },
  {
    id: 'probe-beta',
    name: 'Probe β (Downstream Junction)',
    targetDescription:
      '12-nt labeled oligonucleotide complementary to the 5′-ATATCGTAGCTA-3′ region spanning the EcoRV downstream flank.',
    // Sense target in template: ATATCGTAGCTA -> Probe antisense (5'->3'): TAGCTACGATAT
    sequence: 'TAGCTACGATAT',
    labelType: 'Fluorescein-12-dUTP',
    emissionColor: '#2563EB',
  },
];

export const DNA_LADDER_BP = [6000, 5000, 4000, 3000, 2500, 2000, 1500, 1000, 750, 500, 250];

export function getComplementBase(base: string): string {
  switch (base.toUpperCase()) {
    case 'A':
      return 'T';
    case 'T':
      return 'A';
    case 'G':
      return 'C';
    case 'C':
      return 'G';
    default:
      return 'N';
  }
}

export function getComplementSequence(seq: string): string {
  return seq
    .toUpperCase()
    .split('')
    .map(getComplementBase)
    .join('');
}

export function getReverseComplement(seq: string): string {
  return getComplementSequence(seq).split('').reverse().join('');
}

export function calculateGcContent(seq: string): number {
  const clean = seq.toUpperCase().replace(/[^ATGC]/g, '');
  if (!clean.length) return 0;
  const gcCount = clean.split('').filter((b) => b === 'G' || b === 'C').length;
  return (gcCount / clean.length) * 100;
}

export function findRestrictionSites(
  sequence: string,
  enzymeIds: string[],
): CleavageSite[] {
  const seqUpper = sequence.toUpperCase();
  const sites: CleavageSite[] = [];
  const selectedEnzymes = RESTRICTION_ENZYMES.filter((e) =>
    enzymeIds.includes(e.id),
  );

  for (const enzyme of selectedEnzymes) {
    const motif = enzyme.recognitionSequence.toUpperCase();
    let searchStart = 0;
    while (searchStart <= seqUpper.length - motif.length) {
      const idx = seqUpper.indexOf(motif, searchStart);
      if (idx === -1) break;
      sites.push({
        position: idx,
        cutIndex: idx + enzyme.cutOffsetTop,
        enzymeId: enzyme.id,
        enzymeName: enzyme.name,
        recognitionSequence: enzyme.recognitionSequence,
      });
      searchStart = idx + 1;
    }
  }

  return sites.sort((a, b) => a.cutIndex - b.cutIndex);
}

/**
 * Semi-logarithmic educational agarose electrophoresis migration model.
 * Migration distance scales inversely with log10(fragment length in bp),
 * positively with voltage & run duration, and inversely with agarose gel density.
 */
export function calculateRelativeMobility(
  lengthBp: number,
  conditions: ElectrophoresisConditions,
): number {
  const safeBp = Math.max(150, Math.min(12000, lengthBp));
  // Reference range: 250 bp (fastest) to 6500 bp (slowest)
  const logMin = Math.log10(200);
  const logMax = Math.log10(8000);
  const sizeFraction = 1 - (Math.log10(safeBp) - logMin) / (logMax - logMin);
  const clampedSizeFraction = Math.max(0.06, Math.min(0.98, sizeFraction));

  // Gel density factor: 1.0% agarose is baseline (1.0), higher % slows large fragments more
  const agaroseFactor = Math.pow(1.0 / conditions.agarosePercent, 0.55);
  // Voltage & time factor: 100 V * 60 min = 6000 V-min baseline
  const voltMinutes = conditions.voltage * conditions.runMinutes;
  const progressFactor = Math.min(1.05, voltMinutes / 6200);

  const rawMobility = clampedSizeFraction * agaroseFactor * progressFactor;
  return Math.max(0.02, Math.min(0.95, rawMobility));
}

export function digestAndAnalyzeSample(
  sample: DnaSample,
  enzymeIds: string[],
  probe: DnaProbe | null,
  conditions: ElectrophoresisConditions,
): {
  sites: CleavageSite[];
  fragments: DnaFragment[];
} {
  const sites = findRestrictionSites(sample.sequence, enzymeIds);
  const cutPoints = [0, ...sites.map((s) => s.cutIndex), sample.sequence.length];

  // Deduplicate adjacent identical cut coordinates if two enzymes cut at same index
  const uniqueCutPoints = Array.from(new Set(cutPoints)).sort((a, b) => a - b);

  // Target sense motif that is complementary to the 5'->3' probe sequence
  const targetSenseMotif = probe ? getReverseComplement(probe.sequence) : null;

  const fragments: DnaFragment[] = [];

  for (let i = 0; i < uniqueCutPoints.length - 1; i++) {
    const startNt = uniqueCutPoints[i];
    const endNt = uniqueCutPoints[i + 1];
    const rawSeq = sample.sequence.slice(startNt, endNt);
    const rawLengthNt = rawSeq.length;
    if (rawLengthNt === 0) continue;

    const lengthBp = rawLengthNt * sample.scaleBpFactor;
    const matchedIdx =
      targetSenseMotif !== null ? rawSeq.toUpperCase().indexOf(targetSenseMotif) : -1;

    fragments.push({
      id: `${sample.id}-frag-${i + 1}`,
      sampleId: sample.id,
      fragmentIndex: i + 1,
      startBp: startNt * sample.scaleBpFactor,
      endBp: endNt * sample.scaleBpFactor,
      lengthBp,
      rawLengthNt,
      sequence: rawSeq,
      containsProbeTarget: matchedIdx !== -1,
      matchedProbeId: matchedIdx !== -1 && probe ? probe.id : null,
      matchedPositionNt: matchedIdx !== -1 ? matchedIdx : null,
      relativeMobility: calculateRelativeMobility(lengthBp, conditions),
    });
  }

  return { sites, fragments };
}
