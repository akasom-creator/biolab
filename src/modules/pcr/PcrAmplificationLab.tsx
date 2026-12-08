import { useEffect, useMemo, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BookmarkPlus,
  CheckCircle2,
  Download,
  FileText,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import {
  PCR_TEMPLATES,
  calculatePrimerTm,
  getRecommendedAnnealingTemp,
  simulatePcr,
} from '@/src/lib/calculations/pcrEngine';
import { exportPrintableHtmlReport, exportReportCsv } from '@/src/lib/utils/reportExport';
import {
  AssessmentQuestion,
  PcrParameters,
  SavedExperimentSession,
} from '@/src/types/biolab';
import { DnaHelix3DViewport } from '@/src/components/visualizations/DnaHelix3DViewport';
import { AssessmentQuiz } from '@/src/components/learning/AssessmentQuiz';

interface PcrAmplificationLabProps {
  onSaveSession: (session: SavedExperimentSession) => void;
}

type ThermalPhase = 'denaturation' | 'annealing' | 'extension';

const PCR_ASSESSMENT: AssessmentQuestion[] = [
  {
    id: 'pcr-lab-q1',
    prompt:
      'Why does real-world PCR deviate from the idealized equation N = N₀ × 2ⁿ after approximately 28–32 cycles?',
    options: [
      'DNA polymerase reverses direction and degrades amplicons',
      'Depletion of dNTPs and primers, product strand re-annealing, and gradual thermal decay of Taq polymerase cause an amplification plateau',
      'Denaturation stops working at 95°C after 20 cycles',
      'Hydrogen bonds become covalent bonds after cycle 25',
    ],
    correctIndex: 1,
    explanation:
      'As amplicon concentration rises exponentially, primers and dNTPs become limiting and complementary product strands compete with primers during annealing, driving efficiency toward zero.',
  },
  {
    id: 'pcr-lab-q2',
    prompt:
      'What happens if the annealing temperature is set 10°C higher than the recommended primer melting temperature (Tm)?',
    options: [
      'Amplification yield drops sharply because primers fail to hybridize stably to the template',
      'Taq polymerase amplifies double the normal rate',
      'Non-specific off-target bands multiply rapidly',
      'Template DNA fails to denature at 95°C',
    ],
    correctIndex: 0,
    explanation:
      'Excessively high annealing temperatures exceed the thermal stability of the primer–template duplex, preventing primer binding and starving the reaction of initiation sites.',
  },
];

export function PcrAmplificationLab({ onSaveSession }: PcrAmplificationLabProps) {
  const [params, setParams] = useState<PcrParameters>({
    templateId: PCR_TEMPLATES[0].id,
    initialCopies: 100,
    cycles: 30,
    denaturationTempC: 95,
    annealingTempC: getRecommendedAnnealingTemp(PCR_TEMPLATES[0]),
    extensionTempC: 72,
    efficiency: 0.96,
    useIdealModel: false,
  });

  const [activeCycle, setActiveCycle] = useState<number>(0);
  const [phase, setPhase] = useState<ThermalPhase>('denaturation');
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [saveNotice, setSaveNotice] = useState<string>('');

  const template = useMemo(
    () => PCR_TEMPLATES.find((t) => t.id === params.templateId) ?? PCR_TEMPLATES[0],
    [params.templateId],
  );

  const tmForward = useMemo(
    () => calculatePrimerTm(template.forwardPrimer),
    [template],
  );
  const tmReverse = useMemo(
    () => calculatePrimerTm(template.reversePrimer),
    [template],
  );

  const simulation = useMemo(
    () => simulatePcr(params, template),
    [params, template],
  );

  useEffect(() => {
    if (!isRunning) return;
    const timer = window.setInterval(() => {
      setPhase((prevPhase) => {
        if (prevPhase === 'denaturation') return 'annealing';
        if (prevPhase === 'annealing') return 'extension';
        setActiveCycle((prevCycle) => {
          if (prevCycle >= params.cycles) {
            setIsRunning(false);
            return params.cycles;
          }
          return prevCycle + 1;
        });
        return 'denaturation';
      });
    }, 320);
    return () => window.clearInterval(timer);
  }, [isRunning, params.cycles]);

  const currentPoint =
    simulation.points[Math.min(activeCycle, simulation.points.length - 1)] ??
    simulation.points[0];

  const currentTempC =
    phase === 'denaturation'
      ? params.denaturationTempC
      : phase === 'annealing'
        ? params.annealingTempC
        : params.extensionTempC;

  const visiblePoints = useMemo(
    () => simulation.points.slice(0, Math.max(2, activeCycle + 1)),
    [simulation.points, activeCycle],
  );

  const handleSelectTemplate = (id: string) => {
    const next = PCR_TEMPLATES.find((t) => t.id === id) ?? PCR_TEMPLATES[0];
    setParams((p) => ({
      ...p,
      templateId: next.id,
      annealingTempC: getRecommendedAnnealingTemp(next),
    }));
    setActiveCycle(0);
    setIsRunning(false);
  };

  const handleReset = () => {
    setIsRunning(false);
    setActiveCycle(0);
    setPhase('denaturation');
  };

  const formatCopies = (val: number) => {
    if (val >= 1e6) return val.toExponential(2);
    return Math.round(val).toLocaleString();
  };

  const buildReportPayload = () => ({
    title: `PCR Laboratory: Amplifying ${template.name}`,
    experimentType: 'Molecular Biology — Polymerase Chain Reaction',
    objective:
      'Simulate thermal cycling (denaturation, primer annealing, Taq polymerase extension) and compare idealized exponential growth N = N₀ × 2ⁿ against reagent-limited amplification.',
    parameters: {
      'Target Template': `${template.name} (${template.ampliconLengthBp} bp)`,
      'Initial Copy Number (N₀)': params.initialCopies,
      'Total Cycles (n)': params.cycles,
      'Denaturation Temp': `${params.denaturationTempC} °C`,
      'Annealing Temp': `${params.annealingTempC} °C (Recommended: ${simulation.recommendedAnnealingC} °C)`,
      'Extension Temp': `${params.extensionTempC} °C`,
      'Base Efficiency': `${(params.efficiency * 100).toFixed(0)}%`,
    },
    procedureSteps: [
      'Assembled PCR master mix: DNA template, forward/reverse primers, Taq polymerase, dNTPs, and Mg²⁺ buffer.',
      `Denatured template strands at ${params.denaturationTempC} °C.`,
      `Annealed primers at ${params.annealingTempC} °C based on Wallace Tm (${tmForward}°C / ${tmReverse}°C).`,
      `Extended nascent strands 5′→3′ with Taq polymerase at ${params.extensionTempC} °C over ${params.cycles} cycles.`,
    ],
    results: {
      'Idealized Final Yield (N₀ × 2ⁿ)': `${formatCopies(simulation.finalIdealCopies)} copies`,
      'Realistic Final Yield': `${formatCopies(simulation.finalRealisticCopies)} copies`,
      'Effective Per-Cycle Efficiency': `${(simulation.effectiveEfficiency * 100).toFixed(1)}%`,
      'Estimated Amplicon Mass': `${simulation.estimatedMassNg.toFixed(2)} ng`,
      'Specificity Assessment': simulation.specificityAssessment,
    },
    tableHeaders: ['Cycle', 'Ideal Copies', 'Realistic Copies', 'log10(Realistic)', 'Phase'],
    tableRows: simulation.points.map((pt) => [
      pt.cycle,
      formatCopies(pt.idealCopies),
      formatCopies(pt.actualCopies),
      pt.log10Actual.toFixed(2),
      pt.phaseNote,
    ]),
    interpretation: simulation.interpretationNote,
    limitationsNote:
      'Ideal N = N₀ × 2ⁿ assumes 100% doubling efficiency every cycle without reagent exhaustion. The realistic curve applies an educational logistic saturation plateau and thermal annealing penalty.',
  });

  const handleSave = () => {
    const session: SavedExperimentSession = {
      id: `pcr-${Date.now()}`,
      experimentType: 'pcr',
      title: `PCR Amplification · ${template.name.split('(')[0].trim()} (${params.cycles} cycles)`,
      createdAt: new Date().toISOString(),
      configuration: {
        template: template.name,
        cycles: params.cycles,
        annealingTempC: params.annealingTempC,
        initialCopies: params.initialCopies,
      },
      resultsSummary: {
        'Ideal Yield': formatCopies(simulation.finalIdealCopies),
        'Realistic Yield': formatCopies(simulation.finalRealisticCopies),
        'Efficiency': `${(simulation.effectiveEfficiency * 100).toFixed(1)}%`,
      },
      notes: simulation.interpretationNote,
    };
    onSaveSession(session);
    setSaveNotice('PCR run saved to My Experiments.');
    window.setTimeout(() => setSaveNotice(''), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-[#2563EB]">
              Molecular Biology · Thermal Cycler Simulation
            </div>
            <h2 className="text-2xl font-bold text-[#101B2B] mt-0.5">
              PCR Laboratory: Amplifying DNA
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#101B2B] hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <BookmarkPlus className="w-3.5 h-3.5 text-[#2563EB]" />
              Save Run
            </button>
            <button
              type="button"
              onClick={() => exportReportCsv(buildReportPayload())}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#101B2B] hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </button>
            <button
              type="button"
              onClick={() => exportPrintableHtmlReport(buildReportPayload())}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#101B2B] hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <FileText className="w-3.5 h-3.5" />
              Lab Report
            </button>
          </div>
        </div>

        {saveNotice && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
            <span>{saveNotice}</span>
          </div>
        )}

        {/* Master Mix Reaction Components */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-1 text-xs">
          {[
            { name: 'Template DNA', role: `${template.ampliconLengthBp} bp target locus` },
            { name: 'Forward Primer', role: `Tm ${tmForward} °C (5′→3′)` },
            { name: 'Reverse Primer', role: `Tm ${tmReverse} °C (5′→3′)` },
            { name: 'Taq Polymerase', role: 'Thermostable 5′→3′ synthesis' },
            { name: 'dNTP Mix', role: 'dATP, dTTP, dGTP, dCTP' },
            { name: 'Reaction Buffer', role: 'Tris-HCl + Mg²⁺ cofactor' },
          ].map((comp) => (
            <div
              key={comp.name}
              className="rounded-lg border border-slate-200 bg-[#F5F8FC] p-2.5"
            >
              <div className="font-semibold text-[#101B2B]">{comp.name}</div>
              <div className="text-[11px] text-slate-600 mt-0.5">{comp.role}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Controls */}
        <div className="xl:col-span-4 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#101B2B]">
              Target & Thermal Profile
            </h3>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-600">Target Template</label>
              <select
                value={params.templateId}
                onChange={(e) => handleSelectTemplate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-[#F5F8FC] px-3 py-2 text-xs font-medium text-[#101B2B]"
              >
                {PCR_TEMPLATES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.ampliconLengthBp} bp)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600">Initial Target Copies (N₀)</span>
                <span className="font-mono font-semibold text-[#101B2B] tabular-nums">
                  {params.initialCopies}
                </span>
              </div>
              <input
                type="range"
                min={10}
                max={1000}
                step={10}
                value={params.initialCopies}
                onChange={(e) =>
                  setParams((p) => ({ ...p, initialCopies: Number(e.target.value) }))
                }
                className="w-full biolab-slider"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600">Number of Cycles (n)</span>
                <span className="font-mono font-semibold text-[#101B2B] tabular-nums">
                  {params.cycles} cycles
                </span>
              </div>
              <input
                type="range"
                min={10}
                max={40}
                step={1}
                value={params.cycles}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  setParams((p) => ({ ...p, cycles: next }));
                  setActiveCycle((c) => Math.min(c, next));
                }}
                className="w-full biolab-slider"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600">Denaturation Temperature</span>
                <span className="font-mono font-semibold text-[#101B2B] tabular-nums">
                  {params.denaturationTempC} °C
                </span>
              </div>
              <input
                type="range"
                min={88}
                max={98}
                step={1}
                value={params.denaturationTempC}
                onChange={(e) =>
                  setParams((p) => ({ ...p, denaturationTempC: Number(e.target.value) }))
                }
                className="w-full biolab-slider"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600">
                  Annealing Temp (Rec: {simulation.recommendedAnnealingC} °C)
                </span>
                <span className="font-mono font-semibold text-[#2563EB] tabular-nums">
                  {params.annealingTempC} °C
                </span>
              </div>
              <input
                type="range"
                min={48}
                max={68}
                step={1}
                value={params.annealingTempC}
                onChange={(e) =>
                  setParams((p) => ({ ...p, annealingTempC: Number(e.target.value) }))
                }
                className="w-full biolab-slider"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600">Extension Temperature</span>
                <span className="font-mono font-semibold text-[#101B2B] tabular-nums">
                  {params.extensionTempC} °C
                </span>
              </div>
              <input
                type="range"
                min={66}
                max={76}
                step={1}
                value={params.extensionTempC}
                onChange={(e) =>
                  setParams((p) => ({ ...p, extensionTempC: Number(e.target.value) }))
                }
                className="w-full biolab-slider"
              />
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-600">Model Mode</span>
              <div className="flex items-center gap-1 p-1 bg-[#F5F8FC] rounded-lg border border-slate-200">
                <button
                  type="button"
                  onClick={() => setParams((p) => ({ ...p, useIdealModel: false }))}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    !params.useIdealModel
                      ? 'bg-white text-[#101B2B] shadow-sm'
                      : 'text-slate-500'
                  }`}
                >
                  Realistic Plateau
                </button>
                <button
                  type="button"
                  onClick={() => setParams((p) => ({ ...p, useIdealModel: true }))}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    params.useIdealModel
                      ? 'bg-white text-[#101B2B] shadow-sm'
                      : 'text-slate-500'
                  }`}
                >
                  Ideal (2ⁿ)
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  if (activeCycle >= params.cycles) setActiveCycle(0);
                  setIsRunning((r) => !r);
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2.5 text-xs font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
              >
                {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {isRunning
                  ? 'Pause Cycler'
                  : activeCycle >= params.cycles
                    ? 'Restart PCR'
                    : activeCycle > 0
                      ? 'Resume Cycler'
                      : 'Run Thermal Cycler'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsRunning(false);
                  setActiveCycle(params.cycles);
                  setPhase('extension');
                }}
                className="rounded-lg border border-slate-200 bg-[#F5F8FC] px-3 py-2.5 text-xs font-medium text-[#101B2B] hover:bg-slate-100 whitespace-nowrap shrink-0"
              >
                Jump to End
              </button>
              <button
                type="button"
                onClick={handleReset}
                aria-label="Reset thermal cycler"
                className="rounded-lg border border-slate-200 bg-white p-2.5 text-slate-600 hover:bg-slate-50 shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Right Visualizations & Charts */}
        <div className="xl:col-span-8 space-y-5">
          {/* Live Telemetry Ribbon */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border border-slate-200 bg-white p-3.5">
              <div className="text-[11px] text-slate-500">Current Cycle</div>
              <div className="text-xl font-mono font-bold text-[#101B2B] tabular-nums mt-0.5">
                {activeCycle} / {params.cycles}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5">
              <div className="text-[11px] text-slate-500">Block Temperature</div>
              <div className="text-xl font-mono font-bold text-[#2563EB] tabular-nums mt-0.5">
                {currentTempC} °C
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5">
              <div className="text-[11px] text-slate-500">Target DNA Molecules</div>
              <div className="text-xl font-mono font-bold text-[#101B2B] tabular-nums mt-0.5">
                {formatCopies(
                  params.useIdealModel
                    ? currentPoint.idealCopies
                    : currentPoint.actualCopies,
                )}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5">
              <div className="text-[11px] text-slate-500">Active Step</div>
              <div className="text-sm font-semibold text-[#16A34A] capitalize mt-1.5">
                {phase}
              </div>
            </div>
          </div>

          {/* 3D Molecular Stage reflecting current thermal phase */}
          <div className="space-y-2">
            <DnaHelix3DViewport
              sequence={template.forwardPrimer}
              mode={
                phase === 'denaturation'
                  ? 'denatured'
                  : phase === 'annealing'
                    ? 'pcr-anneal'
                    : 'pcr-extend'
              }
              highlightStart={0}
              highlightLength={8}
              label={`3D PCR Phase: ${phase.toUpperCase()} (${currentTempC}°C)`}
              heightClass="h-[310px]"
            />
            <div className="flex flex-wrap items-center gap-2">
              {(['denaturation', 'annealing', 'extension'] as ThermalPhase[]).map((ph) => (
                <button
                  key={ph}
                  type="button"
                  onClick={() => {
                    setIsRunning(false);
                    setPhase(ph);
                  }}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 ${
                    phase === ph
                      ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Inspect {ph}
                </button>
              ))}
            </div>
          </div>

          {/* Amplification Curve Chart */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-[#101B2B]">
                  PCR Amplification Curve (log₁₀ Target Copy Number vs. Cycle)
                </h3>
                <p className="text-xs text-slate-500">
                  Compares Idealized N = N₀ × 2ⁿ (dashed) against Realistic Efficiency & Reagent Plateau
                  (solid).
                </p>
              </div>
              <span className="text-xs font-mono text-slate-600 tabular-nums">
                Est. Yield: {simulation.estimatedMassNg.toFixed(1)} ng
              </span>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={visiblePoints} margin={{ top: 10, right: 20, left: 4, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis
                    dataKey="cycle"
                    tick={{ fontSize: 11, fill: '#475569' }}
                    label={{ value: 'PCR Cycle (n)', position: 'insideBottom', offset: -4, fontSize: 11 }}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#475569' }}
                    label={{ value: 'log₁₀(Copies)', angle: -90, position: 'insideLeft', fontSize: 11 }}
                  />
                  <Tooltip
                    formatter={(value) => Number(value).toFixed(2)}
                    labelFormatter={(label) => `Cycle ${label}`}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Line
                    type="monotone"
                    dataKey="log10Ideal"
                    name="Ideal Model (N₀ × 2ⁿ)"
                    stroke="#94A3B8"
                    strokeDasharray="5 4"
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="log10Actual"
                    name="Realistic Reaction"
                    stroke="#2563EB"
                    strokeWidth={2.5}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="rounded-lg border border-slate-200 bg-[#F5F8FC] p-3.5 text-xs text-slate-700 leading-relaxed">
              <span className="font-semibold text-[#101B2B]">
                Specificity: {simulation.specificityAssessment} —{' '}
              </span>
              {simulation.interpretationNote}
            </div>
          </div>

          <AssessmentQuiz
            title="Experiment 2 Assessment: PCR Thermal Cycling"
            questions={PCR_ASSESSMENT}
          />
        </div>
      </div>
    </div>
  );
}
