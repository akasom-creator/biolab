export type NavSection =
  | 'dashboard'
  | 'explore'
  | 'laboratory'
  | 'experiments'
  | 'resources'
  | 'progress'
  | 'about';

export type ExperimentType = 'dna-fingerprinting' | 'pcr' | 'enzyme-kinetics';

export type SubjectArea = 'Biochemistry' | 'Molecular Biology' | 'Genetics';

export interface DnaSample {
  id: string;
  label: string;
  organism: string;
  locus: string;
  description: string;
  sequence: string; // 5' -> 3' sense strand
  scaleBpFactor: number; // Educational scale multiplier to map model oligo to realistic kb/bp RFLP sizes
}

export interface RestrictionEnzyme {
  id: string;
  name: string;
  sourceOrganism: string;
  recognitionSequence: string; // 5' -> 3'
  cutOffsetTop: number; // cleavage index on top strand
  cutOffsetBottom: number; // cleavage index on bottom strand (5'->3' sense coordinate)
  overhangType: '5-prime sticky' | '3-prime sticky' | 'blunt';
  optimalTempC: number;
  bufferSystem: string;
}

export interface CleavageSite {
  position: number; // 0-based start index of recognition site
  cutIndex: number; // cleavage coordinate in bp
  enzymeId: string;
  enzymeName: string;
  recognitionSequence: string;
}

export interface DnaFragment {
  id: string;
  sampleId: string;
  fragmentIndex: number;
  startBp: number;
  endBp: number;
  lengthBp: number; // scaled bp for realistic gel mobility
  rawLengthNt: number; // exact sequence length in the computational sequence
  sequence: string;
  containsProbeTarget: boolean;
  matchedProbeId: string | null;
  matchedPositionNt: number | null;
  relativeMobility: number; // 0 to 1 normalized migration distance in agarose gel
}

export interface DnaProbe {
  id: string;
  name: string;
  targetDescription: string;
  sequence: string; // 5' -> 3' probe sequence (will hybridize to complementary sequence or match sense target)
  labelType: string;
  emissionColor: string;
}

export interface ElectrophoresisConditions {
  agarosePercent: number; // 0.7 - 2.0 %
  voltage: number; // 60 - 150 V
  runMinutes: number; // 0 - 90 min
}

export interface PcrParameters {
  templateId: string;
  initialCopies: number; // N0
  cycles: number; // n (10 - 40)
  denaturationTempC: number; // 94 - 98
  annealingTempC: number; // 48 - 68
  extensionTempC: number; // 68 - 74
  efficiency: number; // 0.75 - 1.0 (1.0 = idealized 2^n, <1 realistic or suboptimal annealing)
  useIdealModel: boolean;
}

export interface PcrCyclePoint {
  cycle: number;
  idealCopies: number;
  actualCopies: number;
  log10Ideal: number;
  log10Actual: number;
  phaseNote: string;
}

export type InhibitionType =
  | 'none'
  | 'competitive'
  | 'noncompetitive'
  | 'uncompetitive';

export interface EnzymeKineticsParameters {
  enzymeId: string;
  substrateConcMm: number; // [S] in mM
  enzymeConcNm: number; // [E] in nM
  temperatureC: number; // 15 - 70 °C
  pH: number; // 3.0 - 11.0
  inhibitionType: InhibitionType;
  inhibitorConcMm: number; // [I] in mM
  kiMm: number; // Ki in mM
  baseVmaxPerNm: number; // kcat proxy
  baseKmMm: number; // Km in mM
}

export interface KineticsCurvePoint {
  substrateMm: number;
  velocityBaseline: number;
  velocityCondition: number;
  invSubstrate: number | null;
  invVelocityBaseline: number | null;
  invVelocityCondition: number | null;
}

export interface KineticsSummary {
  effectiveVmax: number;
  apparentVmax: number;
  apparentKm: number;
  currentVelocity: number;
  thermalActivityFactor: number;
  phActivityFactor: number;
  saturationFraction: number;
  catalyticEfficiency: number; // Vmax / Km proxy
  inhibitionNote: string;
}

export interface AssessmentQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LearningModule {
  id: string;
  subject: SubjectArea;
  title: string;
  subtitle: string;
  difficulty: 'Foundational' | 'Intermediate' | 'Advanced';
  estimatedMinutes: number;
  introduction: string;
  objectives: string[];
  explanationSections: {
    heading: string;
    body: string;
    formula?: string;
  }[];
  terminology: {
    term: string;
    definition: string;
  }[];
  applications: string[];
  linkedExperiment?: ExperimentType;
  interactiveVisualizationType:
    | 'dna-helix'
    | 'enzyme-curve'
    | 'gel-separation'
    | 'pcr-cycling'
    | 'inheritance-punnett';
  assessment: AssessmentQuestion[];
}

export interface SavedExperimentSession {
  id: string;
  experimentType: ExperimentType;
  title: string;
  createdAt: string;
  configuration: Record<string, unknown>;
  resultsSummary: Record<string, string | number>;
  notes: string;
}

export interface ModuleProgressRecord {
  moduleId: string;
  completed: boolean;
  quizScore: number | null;
  totalQuestions: number;
  updatedAt: string;
}
