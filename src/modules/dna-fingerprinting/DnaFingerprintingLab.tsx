import { useEffect, useMemo, useState } from 'react';
import {
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BookmarkPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import {
  DNA_LADDER_BP,
  DNA_PROBES,
  DNA_SAMPLES,
  RESTRICTION_ENZYMES,
  calculateGcContent,
  calculateRelativeMobility,
  digestAndAnalyzeSample,
  getComplementSequence,
  getReverseComplement,
} from '@/src/lib/calculations/dnaEngine';
import { exportPrintableHtmlReport, exportReportCsv } from '@/src/lib/utils/reportExport';
import {
  AssessmentQuestion,
  ElectrophoresisConditions,
  SavedExperimentSession,
} from '@/src/types/biolab';
import { AgaroseGelCanvas } from '@/src/components/visualizations/AgaroseGelCanvas';
import { DnaHelix3DViewport } from '@/src/components/visualizations/DnaHelix3DViewport';
import { SouthernBlotVisualizer } from '@/src/components/visualizations/SouthernBlotVisualizer';
import { AssessmentQuiz } from '@/src/components/learning/AssessmentQuiz';

interface DnaFingerprintingLabProps {
  onSaveSession: (session: SavedExperimentSession) => void;
}

const STAGES = [
  { id: 1, title: 'Sample Prep' },
  { id: 2, title: 'Restriction Digest' },
  { id: 3, title: 'Gel Electrophoresis' },
  { id: 4, title: 'Southern Blotting' },
  { id: 5, title: 'Probe Hybridization' },
  { id: 6, title: 'Results & Assessment' },
];

const DNA_ASSESSMENT: AssessmentQuestion[] = [
  {
    id: 'df-q1',
    prompt:
      'In this simulation, why does Sample B produce one larger EcoRI fragment instead of two smaller fragments like Sample A?',
    options: [
      'Sample B has a G→A substitution inside the first GAATTC site, preventing EcoRI cleavage there',
      'Sample B carries an extra phosphate group that reverses electrophoresis polarity',
      'EcoRI cuts RNA templates differently from DNA templates',
      'Higher agarose concentration fuses two separate DNA fragments covalently',
    ],
    correctIndex: 0,
    explanation:
      'EcoRI requires an exact 5′-GAATTC-3′ recognition site. A single nucleotide change to AAATTC prevents cleavage, fusing the two adjacent segments into one combined fragment.',
  },
  {
    id: 'df-q2',
    prompt:
      'Why do only one or two bands appear on the final Southern blot autoradiograph even though ethidium-stained agarose gels show multiple restriction fragments?',
    options: [
      'Smaller fragments evaporate during alkaline transfer',
      'Only fragments carrying a sequence complementary to the labeled probe form stable hybrids after stringent washing',
      'The nylon membrane blocks all fragments shorter than 1,500 bp',
      'DNA ladder fragments degrade during UV crosslinking',
    ],
    correctIndex: 1,
    explanation:
      'Gel staining reveals all double-stranded DNA fragments nonspecifically, whereas Southern blot probing detects only fragments containing bases complementary to the labeled oligonucleotide probe.',
  },
  {
    id: 'df-q3',
    prompt:
      'How does modern forensic DNA profiling differ from the classical RFLP/Southern blot method simulated here?',
    options: [
      'Modern profiling uses multiplex PCR amplification of Short Tandem Repeats (STRs) separated by capillary electrophoresis rather than restriction digestion and Southern blotting',
      'Modern profiling uses paper chromatography instead of electrophoresis',
      'Modern profiling requires milligram quantities of intact genomic DNA',
      'Modern profiling relies exclusively on EcoRV restriction digestion',
    ],
    correctIndex: 0,
    explanation:
      'Classical RFLP Southern blotting requires relatively large intact DNA samples and multi-day membrane transfers. Modern forensic labs amplify picogram quantities of polymorphic STR loci via multiplex PCR.',
  },
];

export function DnaFingerprintingLab({ onSaveSession }: DnaFingerprintingLabProps) {
  const [stage, setStage] = useState<number>(1);
  const [selectedSampleIds, setSelectedSampleIds] = useState<string[]>([
    'sample-a',
    'sample-b',
    'sample-c',
  ]);
  const [inspectedSampleId, setInspectedSampleId] = useState<string>('sample-a');
  const [selectedEnzymeIds, setSelectedEnzymeIds] = useState<string[]>(['ecori']);
  const [selectedProbeId, setSelectedProbeId] = useState<string>('probe-alpha');

  const [gelConditions, setGelConditions] = useState<ElectrophoresisConditions>({
    agarosePercent: 1.0,
    voltage: 100,
    runMinutes: 60,
  });
  const [gelProgress, setGelProgress] = useState<number>(0);
  const [isGelRunning, setIsGelRunning] = useState<boolean>(false);
  const [blotStep, setBlotStep] = useState<number>(1);
  const [saveNotice, setSaveNotice] = useState<string>('');

  const activeProbe = useMemo(
    () => DNA_PROBES.find((p) => p.id === selectedProbeId) ?? DNA_PROBES[0],
    [selectedProbeId],
  );

  const selectedSamples = useMemo(
    () => DNA_SAMPLES.filter((s) => selectedSampleIds.includes(s.id)),
    [selectedSampleIds],
  );

  const inspectedSample = useMemo(
    () =>
      selectedSamples.find((s) => s.id === inspectedSampleId) ??
      selectedSamples[0] ??
      DNA_SAMPLES[0],
    [selectedSamples, inspectedSampleId],
  );

  const analyzedLanes = useMemo(
    () =>
      selectedSamples.map((sample) => {
        const result = digestAndAnalyzeSample(
          sample,
          selectedEnzymeIds,
          activeProbe,
          gelConditions,
        );
        return {
          sample,
          sites: result.sites,
          fragments: result.fragments,
        };
      }),
    [selectedSamples, selectedEnzymeIds, activeProbe, gelConditions],
  );

  const inspectedLane = useMemo(
    () =>
      analyzedLanes.find((l) => l.sample.id === inspectedSample.id) ?? analyzedLanes[0],
    [analyzedLanes, inspectedSample],
  );

  // Semi-log calibration curve points from the DNA ladder
  const calibrationPoints = useMemo(
    () =>
      DNA_LADDER_BP.map((bp) => ({
        bp,
        logBp: Number(Math.log10(bp).toFixed(3)),
        distanceMm: Number(
          (
            calculateRelativeMobility(bp, {
              ...gelConditions,
              runMinutes: gelConditions.runMinutes * Math.max(0.15, gelProgress),
            }) * 80
          ).toFixed(1),
        ),
      })),
    [gelConditions, gelProgress],
  );

  useEffect(() => {
    if (!isGelRunning) return;
    const timer = window.setInterval(() => {
      setGelProgress((prev) => {
        if (prev >= 1) {
          setIsGelRunning(false);
          return 1;
        }
        return Math.min(1, prev + 0.025);
      });
    }, 60);
    return () => window.clearInterval(timer);
  }, [isGelRunning]);

  const toggleSample = (id: string) => {
    setSelectedSampleIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 2) return prev; // Keep at least 2 samples for comparison
        return prev.filter((s) => s !== id);
      }
      return [...prev, id];
    });
  };

  const toggleEnzyme = (id: string) => {
    setSelectedEnzymeIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 1) return prev; // Keep at least 1 enzyme active
        return prev.filter((e) => e !== id);
      }
      return [...prev, id];
    });
  };

  const handleRestartExperiment = () => {
    setStage(1);
    setSelectedSampleIds(['sample-a', 'sample-b', 'sample-c']);
    setSelectedEnzymeIds(['ecori']);
    setSelectedProbeId('probe-alpha');
    setGelConditions({ agarosePercent: 1.0, voltage: 100, runMinutes: 60 });
    setGelProgress(0);
    setIsGelRunning(false);
    setBlotStep(1);
  };

  // Determine 3D window slice centered on first restriction site or probe site
  const dna3DConfig = useMemo(() => {
    const seq = inspectedSample.sequence;
    const firstSite = inspectedLane?.sites[0];
    const probeFrag = inspectedLane?.fragments.find((f) => f.containsProbeTarget);

    if (stage === 5 && probeFrag && probeFrag.matchedPositionNt !== null) {
      const globalPos = Math.round(probeFrag.startBp / inspectedSample.scaleBpFactor) + probeFrag.matchedPositionNt;
      const start = Math.max(0, globalPos - 4);
      return {
        slice: seq.slice(start, start + 22),
        mode: 'hybridized' as const,
        highlightStart: globalPos - start,
        highlightLength: activeProbe.sequence.length,
        cutOffset: -1,
        label: `3D Probe Hybridization (${activeProbe.name})`,
      };
    }

    if (stage === 4) {
      return {
        slice: seq.slice(0, 22),
        mode: 'denatured' as const,
        highlightStart: -1,
        highlightLength: 0,
        cutOffset: -1,
        label: '3D Alkaline Denatured ssDNA Strands',
      };
    }

    if (stage === 2 && firstSite) {
      const start = Math.max(0, firstSite.position - 8);
      return {
        slice: seq.slice(start, start + 22),
        mode: 'cleavage' as const,
        highlightStart: firstSite.position - start,
        highlightLength: firstSite.recognitionSequence.length,
        cutOffset: firstSite.cutIndex - start,
        label: `3D Restriction Cleavage (${firstSite.enzymeName}: ${firstSite.recognitionSequence})`,
      };
    }

    return {
      slice: seq.slice(10, 32),
      mode: 'duplex' as const,
      highlightStart: -1,
      highlightLength: 0,
      cutOffset: -1,
      label: `3D B-DNA Helix (${inspectedSample.label})`,
    };
  }, [inspectedSample, inspectedLane, stage, activeProbe]);

  const enzymeNames = RESTRICTION_ENZYMES.filter((e) =>
    selectedEnzymeIds.includes(e.id),
  )
    .map((e) => e.name)
    .join(' + ');

  const interpretationText = useMemo(() => {
    const summaryParts = analyzedLanes.map((lane) => {
      const hits = lane.fragments.filter((f) => f.containsProbeTarget);
      const hitSizes = hits.length ? hits.map((h) => `${h.lengthBp} bp`).join(', ') : 'None';
      return `${lane.sample.label}: ${lane.fragments.length} total fragments (${lane.fragments.map((f) => f.lengthBp).join(', ')} bp); ${activeProbe.name} binds [${hitSizes}]`;
    });
    return summaryParts.join(' | ');
  }, [analyzedLanes, activeProbe]);

  const buildReportPayload = () => ({
    title: 'DNA Fingerprinting: Restriction Digestion to Southern Blotting',
    experimentType: 'Molecular Biology — RFLP & Southern Blot Simulation',
    objective:
      'Compare simulated DNA alleles using computational restriction cleavage, semi-logarithmic agarose gel electrophoresis, and sequence-specific Southern blot probe hybridization.',
    parameters: {
      'Selected Samples': selectedSamples.map((s) => s.label).join('; '),
      'Restriction Enzymes': enzymeNames,
      'Agarose Gel Concentration': `${gelConditions.agarosePercent.toFixed(1)}%`,
      'Electrophoresis Voltage': `${gelConditions.voltage} V`,
      'Run Duration': `${gelConditions.runMinutes} min`,
      'Labeled Probe': `${activeProbe.name} (5′-${activeProbe.sequence}-3′)`,
    },
    procedureSteps: [
      'Selected double-stranded DNA target samples and inspected GC composition.',
      `Digested sequences in silico with ${enzymeNames} at exact palindromic recognition sites.`,
      `Separated resulting restriction fragments through ${gelConditions.agarosePercent.toFixed(1)}% agarose at ${gelConditions.voltage} V for ${gelConditions.runMinutes} min.`,
      'Denatured duplex fragments into single strands and capillary-transferred bands to nylon membrane.',
      `Hybridized ${activeProbe.name} via complementary Watson–Crick pairing and washed unbound probe.`,
    ],
    results: {
      'Total Lanes Analyzed': analyzedLanes.length,
      'Total Cleavage Sites Found': analyzedLanes.reduce((sum, l) => sum + l.sites.length, 0),
      'Probe-Positive Bands Detected': analyzedLanes.reduce(
        (sum, l) => sum + l.fragments.filter((f) => f.containsProbeTarget).length,
        0,
      ),
    },
    tableHeaders: ['Sample', 'Fragment #', 'Length (bp)', 'Coordinates (bp)', 'Probe Match'],
    tableRows: analyzedLanes.flatMap((lane) =>
      lane.fragments.map((frag) => [
        lane.sample.label,
        frag.fragmentIndex,
        frag.lengthBp,
        `${frag.startBp}–${frag.endBp}`,
        frag.containsProbeTarget ? `Yes (${activeProbe.name})` : 'No',
      ]),
    ),
    interpretation: interpretationText,
    limitationsNote:
      'This is an educational simulation of classical RFLP and Southern blotting. Fragment lengths use a scaled model sequence and idealized semi-log agarose mobility; modern forensic identification uses multiplex PCR of Short Tandem Repeat (STR) loci rather than Southern blots.',
  });

  const handleSave = () => {
    const session: SavedExperimentSession = {
      id: `dna-${Date.now()}`,
      experimentType: 'dna-fingerprinting',
      title: `DNA Fingerprinting (${enzymeNames} · ${activeProbe.name.split(' ')[0]} ${activeProbe.name.split(' ')[1]})`,
      createdAt: new Date().toISOString(),
      configuration: {
        samples: selectedSamples.map((s) => s.label),
        enzymes: enzymeNames,
        agarosePercent: gelConditions.agarosePercent,
        voltage: gelConditions.voltage,
        probe: activeProbe.name,
      },
      resultsSummary: {
        'Lanes': analyzedLanes.length,
        'Total Fragments': analyzedLanes.reduce((s, l) => s + l.fragments.length, 0),
        'Probe Matches': analyzedLanes.reduce(
          (s, l) => s + l.fragments.filter((f) => f.containsProbeTarget).length,
          0,
        ),
      },
      notes: interpretationText,
    };
    onSaveSession(session);
    setSaveNotice('Session saved to My Experiments.');
    window.setTimeout(() => setSaveNotice(''), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Header & Stage Stepper */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-[#2563EB]">
              Molecular Biology · Flagship RFLP Simulation
            </div>
            <h2 className="text-2xl font-bold text-[#101B2B] mt-0.5">
              DNA Fingerprinting: From Restriction Digestion to Southern Blotting
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#101B2B] hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <BookmarkPlus className="w-3.5 h-3.5 text-[#2563EB]" />
              Save Run
            </button>
            <button
              type="button"
              onClick={() => exportReportCsv(buildReportPayload())}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#101B2B] hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </button>
            <button
              type="button"
              onClick={() => exportPrintableHtmlReport(buildReportPayload())}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#101B2B] hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <FileText className="w-3.5 h-3.5" />
              Lab Report
            </button>
            <button
              type="button"
              onClick={handleRestartExperiment}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
        </div>

        {saveNotice && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
            <span>{saveNotice}</span>
          </div>
        )}

        {/* Stage Navigation Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 pt-1">
          {STAGES.map((s) => {
            const active = stage === s.id;
            const done = stage > s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setStage(s.id)}
                className={`rounded-lg border px-3 py-2 text-left transition-colors ${
                  active
                    ? 'border-[#2563EB] bg-[#2563EB] text-white'
                    : done
                      ? 'border-emerald-200 bg-emerald-50/70 text-[#101B2B] hover:bg-emerald-50'
                      : 'border-slate-200 bg-[#F5F8FC] text-slate-700 hover:bg-slate-100'
                }`}
              >
                <div
                  className={`text-[11px] font-mono ${
                    active ? 'text-blue-100' : done ? 'text-[#16A34A]' : 'text-slate-500'
                  }`}
                >
                  Stage 0{s.id}
                </div>
                <div className="text-xs font-semibold truncate mt-0.5">{s.title}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Control & Materials Panel */}
        <div className="xl:col-span-4 space-y-4">
          {/* Sample Selector (always accessible) */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#101B2B]">
                DNA Samples (Select 2–4 Lanes)
              </h3>
              <span className="text-xs font-mono text-slate-500 tabular-nums">
                {selectedSamples.length} active
              </span>
            </div>
            <div className="space-y-2">
              {DNA_SAMPLES.map((sample) => {
                const isSelected = selectedSampleIds.includes(sample.id);
                const isInspected = inspectedSample.id === sample.id;
                return (
                  <div
                    key={sample.id}
                    className={`rounded-lg border p-3 transition-colors ${
                      isSelected
                        ? 'border-[#2563EB]/40 bg-blue-50/40'
                        : 'border-slate-200 bg-[#F5F8FC]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <label className="flex items-start gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSample(sample.id)}
                          className="mt-1 rounded border-slate-300 text-[#2563EB]"
                        />
                        <div>
                          <div className="text-xs font-semibold text-[#101B2B]">
                            {sample.label}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {sample.sequence.length * sample.scaleBpFactor} bp · GC{' '}
                            {calculateGcContent(sample.sequence).toFixed(1)}%
                          </div>
                        </div>
                      </label>
                      {isSelected && (
                        <button
                          type="button"
                          onClick={() => setInspectedSampleId(sample.id)}
                          className={`text-[11px] font-medium px-2 py-0.5 rounded whitespace-nowrap shrink-0 ${
                            isInspected
                              ? 'bg-[#101B2B] text-white'
                              : 'bg-white border border-slate-200 text-slate-600 hover:text-[#101B2B]'
                          }`}
                        >
                          {isInspected ? 'Inspecting' : 'Inspect'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Stage-Specific Controls */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#101B2B]">
              Experimental Controls
            </h3>

            {/* Restriction Enzyme Controls */}
            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-600">
                Restriction Endonucleases (Molecular Scissors)
              </div>
              <div className="grid grid-cols-2 gap-2">
                {RESTRICTION_ENZYMES.map((enz) => {
                  const active = selectedEnzymeIds.includes(enz.id);
                  return (
                    <button
                      key={enz.id}
                      type="button"
                      onClick={() => toggleEnzyme(enz.id)}
                      className={`rounded-lg border px-3 py-2 text-left transition-colors ${
                        active
                          ? 'border-[#2563EB] bg-blue-50 text-[#101B2B]'
                          : 'border-slate-200 bg-[#F5F8FC] text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <div className="text-xs font-semibold">{enz.name}</div>
                      <div className="text-[11px] font-mono text-slate-500">
                        5′-{enz.recognitionSequence}-3′
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Gel Electrophoresis Controls */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="text-xs font-medium text-slate-600">
                Agarose Gel & Power Supply
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-600">Agarose Concentration</span>
                  <span className="font-mono font-semibold text-[#101B2B] tabular-nums">
                    {gelConditions.agarosePercent.toFixed(1)} % (w/v)
                  </span>
                </div>
                <input
                  type="range"
                  min={0.7}
                  max={2.0}
                  step={0.1}
                  value={gelConditions.agarosePercent}
                  onChange={(e) =>
                    setGelConditions((c) => ({ ...c, agarosePercent: Number(e.target.value) }))
                  }
                  className="w-full biolab-slider"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-600">Applied Voltage</span>
                  <span className="font-mono font-semibold text-[#101B2B] tabular-nums">
                    {gelConditions.voltage} V
                  </span>
                </div>
                <input
                  type="range"
                  min={60}
                  max={150}
                  step={10}
                  value={gelConditions.voltage}
                  onChange={(e) =>
                    setGelConditions((c) => ({ ...c, voltage: Number(e.target.value) }))
                  }
                  className="w-full biolab-slider"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-600">Electrophoresis Run Time</span>
                  <span className="font-mono font-semibold text-[#101B2B] tabular-nums">
                    {gelConditions.runMinutes} min
                  </span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={90}
                  step={5}
                  value={gelConditions.runMinutes}
                  onChange={(e) =>
                    setGelConditions((c) => ({ ...c, runMinutes: Number(e.target.value) }))
                  }
                  className="w-full biolab-slider"
                />
              </div>
            </div>

            {/* Probe Selector */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <div className="text-xs font-medium text-slate-600">
                Labeled Hybridization Probe
              </div>
              {DNA_PROBES.map((probe) => {
                const active = probe.id === selectedProbeId;
                return (
                  <button
                    key={probe.id}
                    type="button"
                    onClick={() => setSelectedProbeId(probe.id)}
                    className={`w-full rounded-lg border p-2.5 text-left transition-colors ${
                      active
                        ? 'border-[#06B6D4] bg-cyan-50/70 text-[#101B2B]'
                        : 'border-slate-200 bg-[#F5F8FC] text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <div className="text-xs font-semibold">{probe.name}</div>
                    <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                      5′-{probe.sequence}-3′ · {probe.labelType}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Interactive Visualization & Analysis Stage */}
        <div className="xl:col-span-8 space-y-5">
          {/* STAGE 1: Sample Preparation */}
          {stage === 1 && (
            <div className="space-y-5">
              <DnaHelix3DViewport
                sequence={dna3DConfig.slice}
                mode="duplex"
                label={dna3DConfig.label}
              />

              <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-[#101B2B]">
                    Double-Stranded Sequence Inspection · {inspectedSample.label}
                  </h3>
                  <span className="text-xs font-mono text-slate-500 tabular-nums">
                    {inspectedSample.sequence.length} model nt (scaled{' '}
                    {inspectedSample.sequence.length * inspectedSample.scaleBpFactor} bp)
                  </span>
                </div>
                <p className="text-sm text-slate-600">{inspectedSample.description}</p>

                <div className="rounded-lg bg-[#101B2B] p-4 font-mono text-xs overflow-x-auto leading-relaxed">
                  <div className="text-cyan-300 whitespace-nowrap">
                    5′- {inspectedSample.sequence.slice(0, 72)} ... -3′
                  </div>
                  <div className="text-slate-500 whitespace-nowrap">
                    &nbsp;&nbsp;&nbsp;&nbsp;{'|'.repeat(72)}
                  </div>
                  <div className="text-emerald-300 whitespace-nowrap">
                    3′- {getComplementSequence(inspectedSample.sequence.slice(0, 72))} ... -5′
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="rounded-lg border border-slate-200 bg-[#F5F8FC] p-3">
                    <div className="text-slate-500">Organism / Locus</div>
                    <div className="font-semibold text-[#101B2B] mt-0.5">
                      {inspectedSample.locus}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-[#F5F8FC] p-3">
                    <div className="text-slate-500">GC Content</div>
                    <div className="font-mono font-semibold text-[#101B2B] mt-0.5 tabular-nums">
                      {calculateGcContent(inspectedSample.sequence).toFixed(1)}%
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-[#F5F8FC] p-3">
                    <div className="text-slate-500">Educational Scale</div>
                    <div className="font-mono font-semibold text-[#101B2B] mt-0.5">
                      1 nt = {inspectedSample.scaleBpFactor} bp
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STAGE 2: Restriction Digestion */}
          {stage === 2 && (
            <div className="space-y-5">
              <DnaHelix3DViewport
                sequence={dna3DConfig.slice}
                mode="cleavage"
                highlightStart={dna3DConfig.highlightStart}
                highlightLength={dna3DConfig.highlightLength}
                cutOffset={dna3DConfig.cutOffset}
                label={dna3DConfig.label}
              />

              <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-[#101B2B]">
                    Computational Restriction Cleavage · {inspectedSample.label}
                  </h3>
                  <span className="text-xs font-mono text-[#2563EB] font-medium">
                    Enzymes: {enzymeNames}
                  </span>
                </div>

                <p className="text-sm text-slate-600">
                  Type II restriction endonucleases scan the duplex for exact palindromic recognition
                  sequences and cleave phosphodiester bonds on both strands. Below are the exact
                  computed cut positions and resulting fragments for{' '}
                  <span className="font-medium text-[#101B2B]">{inspectedSample.label}</span>.
                </p>

                {/* Linear cleavage map */}
                <div className="rounded-lg border border-slate-200 bg-[#F5F8FC] p-4 space-y-2">
                  <div className="text-xs font-medium text-slate-600">
                    Linear Restriction Map (0 –{' '}
                    {inspectedSample.sequence.length * inspectedSample.scaleBpFactor} bp)
                  </div>
                  <div className="relative h-12 flex items-center">
                    <div className="w-full h-2.5 rounded-full bg-slate-300 relative">
                      {inspectedLane?.sites.map((site) => {
                        const pct = (site.cutIndex / inspectedSample.sequence.length) * 100;
                        return (
                          <div
                            key={`${site.enzymeId}-${site.cutIndex}`}
                            style={{ left: `${pct}%` }}
                            className="absolute -top-3 -translate-x-1/2 flex flex-col items-center"
                          >
                            <span className="text-[10px] font-mono font-semibold text-[#2563EB] whitespace-nowrap">
                              {site.enzymeName}
                            </span>
                            <span className="w-0.5 h-6 bg-amber-500 mt-0.5" />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Fragment table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2 pr-4 font-medium">Fragment</th>
                        <th className="py-2 pr-4 font-medium">Span (bp)</th>
                        <th className="py-2 pr-4 font-medium">Length (bp)</th>
                        <th className="py-2 font-medium">5′ Sequence Preview</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {inspectedLane?.fragments.map((frag) => (
                        <tr key={frag.id}>
                          <td className="py-2 pr-4 font-mono font-semibold text-[#101B2B]">
                            #{frag.fragmentIndex}
                          </td>
                          <td className="py-2 pr-4 font-mono text-slate-600 tabular-nums">
                            {frag.startBp} – {frag.endBp}
                          </td>
                          <td className="py-2 pr-4 font-mono font-semibold text-[#2563EB] tabular-nums">
                            {frag.lengthBp} bp
                          </td>
                          <td className="py-2 font-mono text-slate-500">
                            5′-{frag.sequence.slice(0, 18)}…-3′
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* STAGE 3: Agarose Gel Electrophoresis */}
          {stage === 3 && (
            <div className="space-y-5">
              <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold text-[#101B2B]">
                      Agarose Gel Electrophoresis Separation
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Negatively charged DNA migrates toward the (+) anode; shorter fragments navigate
                      agarose pores faster than larger fragments.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (gelProgress >= 1) setGelProgress(0);
                        setIsGelRunning((r) => !r);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
                    >
                      {isGelRunning ? (
                        <Pause className="w-3.5 h-3.5" />
                      ) : (
                        <Play className="w-3.5 h-3.5" />
                      )}
                      {isGelRunning
                        ? 'Pause Run'
                        : gelProgress >= 1
                          ? 'Re-run Gel'
                          : gelProgress > 0
                            ? 'Resume Gel'
                            : 'Start Electrophoresis'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsGelRunning(false);
                        setGelProgress(1);
                      }}
                      className="rounded-lg border border-slate-200 bg-[#F5F8FC] px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
                    >
                      Complete Run
                    </button>
                  </div>
                </div>

                <AgaroseGelCanvas
                  lanes={analyzedLanes}
                  conditions={gelConditions}
                  progressFraction={gelProgress}
                />

                {/* Calibration Curve */}
                <div className="rounded-lg border border-slate-200 bg-[#F5F8FC] p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-xs font-semibold text-[#101B2B]">
                      Semi-Logarithmic Size Calibration Curve (DNA Ladder Standard)
                    </h4>
                    <span className="text-[11px] font-mono text-slate-500">
                      Distance (mm) vs log₁₀(bp)
                    </span>
                  </div>
                  <div className="h-44 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <ScatterChart margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis
                          type="number"
                          dataKey="distanceMm"
                          name="Distance"
                          unit=" mm"
                          tick={{ fontSize: 11, fill: '#475569' }}
                          domain={[0, 80]}
                        />
                        <YAxis
                          type="number"
                          dataKey="logBp"
                          name="log10(bp)"
                          tick={{ fontSize: 11, fill: '#475569' }}
                          domain={[2.3, 3.9]}
                        />
                        <Tooltip
                          cursor={{ strokeDasharray: '3 3' }}
                          formatter={(val, name) => [String(val), String(name)]}
                        />
                        <Scatter name="Ladder Bands" data={calibrationPoints} fill="#2563EB" />
                      </ScatterChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STAGE 4: Southern Blotting */}
          {stage === 4 && (
            <div className="space-y-5">
              <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-[#101B2B]">
                      Southern Blot Workflow (Steps 1–6)
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Step sequentially through denaturation, capillary membrane transfer, immobilization,
                      hybridization, washing, and detection.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={blotStep <= 1}
                      onClick={() => setBlotStep((s) => Math.max(1, s - 1))}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-[#101B2B] disabled:opacity-40 whitespace-nowrap shrink-0"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      Prev Step
                    </button>
                    <button
                      type="button"
                      disabled={blotStep >= 6}
                      onClick={() => setBlotStep((s) => Math.min(6, s + 1))}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-medium text-white disabled:opacity-40 whitespace-nowrap shrink-0"
                    >
                      Next Step
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                  {[
                    '1. Denature',
                    '2. Transfer',
                    '3. Immobilize',
                    '4. Hybridize',
                    '5. Wash',
                    '6. Detect',
                  ].map((label, idx) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => setBlotStep(idx + 1)}
                      className={`rounded-md py-1.5 px-2 text-[11px] font-medium transition-colors whitespace-nowrap truncate ${
                        blotStep === idx + 1
                          ? 'bg-[#101B2B] text-white'
                          : blotStep > idx + 1
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-[#F5F8FC] text-slate-600 border border-slate-200'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <SouthernBlotVisualizer
                lanes={analyzedLanes}
                conditions={gelConditions}
                probe={activeProbe}
                blotStep={blotStep}
              />
            </div>
          )}

          {/* STAGE 5: DNA Probe Hybridization */}
          {stage === 5 && (
            <div className="space-y-5">
              <DnaHelix3DViewport
                sequence={dna3DConfig.slice}
                mode="hybridized"
                highlightStart={dna3DConfig.highlightStart}
                highlightLength={dna3DConfig.highlightLength}
                label={dna3DConfig.label}
              />

              <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
                <h3 className="text-base font-semibold text-[#101B2B]">
                  Complementary Base-Pair Matching · {activeProbe.name}
                </h3>
                <p className="text-sm text-slate-600">{activeProbe.targetDescription}</p>

                <div className="rounded-lg bg-[#101B2B] p-4 font-mono text-xs space-y-1.5">
                  <div className="text-slate-400">
                    Target Sense Locus (5′→3′):{' '}
                    <span className="text-emerald-300 font-semibold">
                      {getReverseComplement(activeProbe.sequence)}
                    </span>
                  </div>
                  <div className="text-slate-500">
                    Watson–Crick Hydrogen Bonds:{' '}
                    <span>{'|'.repeat(activeProbe.sequence.length)}</span>
                  </div>
                  <div className="text-slate-400">
                    Labeled Probe (3′←5′):&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
                    <span className="text-cyan-300 font-semibold">
                      {activeProbe.sequence.split('').reverse().join('')}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[#101B2B]">
                    Hybridization Results by Sample Lane
                  </div>
                  {analyzedLanes.map((lane) => {
                    const hits = lane.fragments.filter((f) => f.containsProbeTarget);
                    return (
                      <div
                        key={lane.sample.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-[#F5F8FC] px-4 py-2.5 text-xs"
                      >
                        <span className="font-semibold text-[#101B2B]">{lane.sample.label}</span>
                        <span className="font-mono text-slate-700 tabular-nums">
                          {hits.length > 0
                            ? `Hybridized fragment(s): ${hits.map((h) => `${h.lengthBp} bp`).join(', ')}`
                            : 'No complementary target intact (cut or absent)'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STAGE 6: Results & Assessment */}
          {stage === 6 && (
            <div className="space-y-5">
              <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
                <h3 className="text-base font-semibold text-[#101B2B]">
                  Final Banding Pattern Comparison & Scientific Interpretation
                </h3>

                <AgaroseGelCanvas
                  lanes={analyzedLanes}
                  conditions={gelConditions}
                  progressFraction={1}
                  highlightProbeMatches={true}
                  probeColor={activeProbe.emissionColor}
                />

                <div className="rounded-lg border border-slate-200 bg-[#F5F8FC] p-4 space-y-2 text-sm text-slate-700">
                  <div className="font-semibold text-[#101B2B]">
                    Automated Sample Comparison Summary
                  </div>
                  <p className="text-xs leading-relaxed">{interpretationText}</p>
                  <p className="text-xs leading-relaxed text-slate-600 pt-1 border-t border-slate-200">
                    <strong>Classical RFLP vs. Modern STR Profiling:</strong> This simulation models the
                    classical restriction fragment length polymorphism (RFLP) and Southern blot pipeline
                    pioneered in the 1980s. Modern forensic and clinical DNA profiling instead amplifies
                    highly polymorphic Short Tandem Repeat (STR) loci via multiplex PCR and capillary
                    electrophoresis. <em>Note: This is a simplified educational model, not a forensic identification system.</em>
                  </p>
                </div>
              </div>

              <AssessmentQuiz
                title="Experiment 1 Assessment: RFLP & Southern Blotting"
                questions={DNA_ASSESSMENT}
              />
            </div>
          )}

          {/* Stage Prev / Next Footer */}
          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              disabled={stage <= 1}
              onClick={() => setStage((s) => Math.max(1, s - 1))}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-[#101B2B] hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <ChevronLeft className="w-4 h-4" />
              Previous Stage
            </button>
            <button
              type="button"
              disabled={stage >= 6}
              onClick={() => setStage((s) => Math.min(6, s + 1))}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              Next Stage
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
