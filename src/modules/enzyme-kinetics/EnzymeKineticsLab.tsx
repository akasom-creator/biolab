import { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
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
  Plus,
  RotateCcw,
} from 'lucide-react';
import {
  ENZYME_PROFILES,
  computeKinetics,
} from '@/src/lib/calculations/enzymeEngine';
import { exportPrintableHtmlReport, exportReportCsv } from '@/src/lib/utils/reportExport';
import {
  AssessmentQuestion,
  EnzymeKineticsParameters,
  InhibitionType,
  SavedExperimentSession,
} from '@/src/types/biolab';
import { EnzymeKinetics3DViewport } from '@/src/components/visualizations/EnzymeKinetics3DViewport';
import { AssessmentQuiz } from '@/src/components/learning/AssessmentQuiz';

interface EnzymeKineticsLabProps {
  onSaveSession: (session: SavedExperimentSession) => void;
}

interface TrialSnapshot {
  id: string;
  label: string;
  inhibition: InhibitionType;
  apparentVmax: number;
  apparentKm: number;
  currentVelocity: number;
  tempC: number;
  pH: number;
}

const ENZYME_ASSESSMENT: AssessmentQuestion[] = [
  {
    id: 'enz-lab-q1',
    prompt:
      'In pure noncompetitive inhibition, why does increasing substrate concentration [S] fail to restore Vmax to the uninhibited level?',
    options: [
      'The inhibitor binds an allosteric site distinct from the active site, reducing the fraction of catalytically functional enzyme regardless of [S]',
      'The inhibitor covalently destroys the substrate molecules',
      'Noncompetitive inhibitors double Km so saturation is unreachable',
      'High [S] denatures the enzyme at 37°C',
    ],
    correctIndex: 0,
    explanation:
      'Because a noncompetitive inhibitor binds equally to free enzyme (E) and the ES complex at an allosteric site, substrate binding cannot displace it, permanently lowering apparent Vmax.',
  },
  {
    id: 'enz-lab-q2',
    prompt:
      'Why does initial reaction velocity fall sharply when temperature rises significantly above an enzyme’s thermal optimum (e.g., 60°C)?',
    options: [
      'Substrate kinetic energy drops to zero',
      'Thermal energy disrupts non-covalent hydrogen bonds and hydrophobic interactions, denaturing the active-site 3D conformation',
      'Km becomes negative at high temperatures',
      'Water freezes inside the active site',
    ],
    correctIndex: 1,
    explanation:
      'While moderate warming accelerates molecular collisions, excessive thermal energy unfolds the tertiary protein structure and distorts the catalytic cleft.',
  },
];

export function EnzymeKineticsLab({ onSaveSession }: EnzymeKineticsLabProps) {
  const [params, setParams] = useState<EnzymeKineticsParameters>({
    enzymeId: ENZYME_PROFILES[0].id,
    substrateConcMm: 2.5,
    enzymeConcNm: 20,
    temperatureC: ENZYME_PROFILES[0].optimalTempC,
    pH: ENZYME_PROFILES[0].optimalPh,
    inhibitionType: 'none',
    inhibitorConcMm: 1.5,
    kiMm: 1.2,
    baseVmaxPerNm: ENZYME_PROFILES[0].kcatFactor,
    baseKmMm: ENZYME_PROFILES[0].defaultKmMm,
  });

  const [chartMode, setChartMode] = useState<'mm' | 'lb'>('mm');
  const [trials, setTrials] = useState<TrialSnapshot[]>([]);
  const [saveNotice, setSaveNotice] = useState<string>('');

  const profile = useMemo(
    () => ENZYME_PROFILES.find((e) => e.id === params.enzymeId) ?? ENZYME_PROFILES[0],
    [params.enzymeId],
  );

  const { summary, curve } = useMemo(
    () => computeKinetics(params, profile),
    [params, profile],
  );

  const lineweaverData = useMemo(
    () =>
      curve.filter(
        (pt) =>
          pt.invSubstrate !== null &&
          pt.invVelocityBaseline !== null &&
          pt.invVelocityCondition !== null,
      ),
    [curve],
  );

  const handleSelectEnzyme = (id: string) => {
    const next = ENZYME_PROFILES.find((e) => e.id === id) ?? ENZYME_PROFILES[0];
    setParams((p) => ({
      ...p,
      enzymeId: next.id,
      temperatureC: next.optimalTempC,
      pH: next.optimalPh,
      baseVmaxPerNm: next.kcatFactor,
      baseKmMm: next.defaultKmMm,
    }));
  };

  const handleReset = () => {
    setParams({
      enzymeId: profile.id,
      substrateConcMm: 2.5,
      enzymeConcNm: 20,
      temperatureC: profile.optimalTempC,
      pH: profile.optimalPh,
      inhibitionType: 'none',
      inhibitorConcMm: 1.5,
      kiMm: 1.2,
      baseVmaxPerNm: profile.kcatFactor,
      baseKmMm: profile.defaultKmMm,
    });
  };

  const handleRecordTrial = () => {
    setTrials((prev) => [
      {
        id: `trial-${Date.now()}`,
        label: `Trial ${prev.length + 1} (${params.inhibitionType})`,
        inhibition: params.inhibitionType,
        apparentVmax: summary.apparentVmax,
        apparentKm: summary.apparentKm,
        currentVelocity: summary.currentVelocity,
        tempC: params.temperatureC,
        pH: params.pH,
      },
      ...prev.slice(0, 5),
    ]);
  };

  const buildReportPayload = () => ({
    title: `Enzyme Kinetics: ${profile.name} (${profile.ecNumber})`,
    experimentType: 'Biochemistry — Michaelis–Menten & Inhibition Kinetics',
    objective:
      'Analyze how substrate concentration, enzyme concentration, temperature, pH, and reversible inhibitors alter initial reaction velocity (v), apparent Km, and apparent Vmax.',
    parameters: {
      'Enzyme': `${profile.name} (${profile.ecNumber})`,
      'Substrate': profile.substrateName,
      'Substrate Concentration [S]': `${params.substrateConcMm.toFixed(2)} mM`,
      'Enzyme Concentration [E]': `${params.enzymeConcNm} nM`,
      'Temperature': `${params.temperatureC} °C (Optimum: ${profile.optimalTempC} °C)`,
      'Buffer pH': `${params.pH.toFixed(1)} (Optimum: ${profile.optimalPh.toFixed(1)})`,
      'Inhibition Mode': params.inhibitionType,
      'Inhibitor [I] / Ki': `${params.inhibitorConcMm.toFixed(2)} mM / ${params.kiMm.toFixed(2)} mM`,
    },
    procedureSteps: [
      `Prepared buffered ${profile.name} assay at pH ${params.pH.toFixed(1)} and ${params.temperatureC} °C.`,
      `Varied substrate [S] across 0–${Math.max(15, Math.ceil(profile.defaultKmMm * 8))} mM using v = (Vmax × [S]) / (Km + [S]).`,
      `Evaluated ${params.inhibitionType} kinetic profile relative to uninhibited baseline.`,
    ],
    results: {
      'Current Initial Velocity (v)': `${summary.currentVelocity.toFixed(2)} µM/min`,
      'Apparent Vmax': `${summary.apparentVmax.toFixed(2)} µM/min`,
      'Apparent Km': `${summary.apparentKm.toFixed(2)} mM`,
      'Thermal Activity Factor': `${(summary.thermalActivityFactor * 100).toFixed(0)}%`,
      'pH Activity Factor': `${(summary.phActivityFactor * 100).toFixed(0)}%`,
    },
    tableHeaders: ['[S] (mM)', 'Baseline v (µM/min)', 'Condition v (µM/min)'],
    tableRows: curve.map((pt) => [
      pt.substrateMm,
      pt.velocityBaseline,
      pt.velocityCondition,
    ]),
    interpretation: summary.inhibitionNote,
    limitationsNote:
      'Assumes steady-state Michaelis–Menten initial velocity ([S] >> [E], negligible reverse reaction) and idealized reversible inhibition constants.',
  });

  const handleSave = () => {
    const session: SavedExperimentSession = {
      id: `enz-${Date.now()}`,
      experimentType: 'enzyme-kinetics',
      title: `Enzyme Kinetics · ${profile.name} (${params.inhibitionType})`,
      createdAt: new Date().toISOString(),
      configuration: {
        enzyme: profile.name,
        substrateMm: params.substrateConcMm,
        temperatureC: params.temperatureC,
        pH: params.pH,
        inhibition: params.inhibitionType,
      },
      resultsSummary: {
        'Velocity v': `${summary.currentVelocity.toFixed(1)} µM/min`,
        'Apparent Vmax': `${summary.apparentVmax.toFixed(1)} µM/min`,
        'Apparent Km': `${summary.apparentKm.toFixed(2)} mM`,
      },
      notes: summary.inhibitionNote,
    };
    onSaveSession(session);
    setSaveNotice('Enzyme kinetics run saved to My Experiments.');
    window.setTimeout(() => setSaveNotice(''), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-[#2563EB]">
              Biochemistry · Michaelis–Menten & Reversible Inhibition
            </div>
            <h2 className="text-2xl font-bold text-[#101B2B] mt-0.5">
              Enzyme Kinetics: Understanding Reaction Rates
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRecordTrial}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-[#F5F8FC] px-3 py-1.5 text-xs font-medium text-[#101B2B] hover:bg-slate-100 whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5 text-[#2563EB]" />
              Pin Trial
            </button>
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
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 whitespace-nowrap shrink-0"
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
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Parameter Deck */}
        <div className="xl:col-span-4 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#101B2B]">Assay Parameters</h3>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-600">Enzyme System</label>
              <select
                value={params.enzymeId}
                onChange={(e) => handleSelectEnzyme(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-[#F5F8FC] px-3 py-2 text-xs font-medium text-[#101B2B]"
              >
                {ENZYME_PROFILES.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name} ({e.ecNumber})
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-500 leading-relaxed">{profile.description}</p>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600">Substrate [S]</span>
                <span className="font-mono font-semibold text-[#101B2B] tabular-nums">
                  {params.substrateConcMm.toFixed(2)} mM
                </span>
              </div>
              <input
                type="range"
                min={0.1}
                max={15}
                step={0.1}
                value={params.substrateConcMm}
                onChange={(e) =>
                  setParams((p) => ({ ...p, substrateConcMm: Number(e.target.value) }))
                }
                className="w-full biolab-slider"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600">Enzyme [E]</span>
                <span className="font-mono font-semibold text-[#101B2B] tabular-nums">
                  {params.enzymeConcNm} nM
                </span>
              </div>
              <input
                type="range"
                min={5}
                max={50}
                step={1}
                value={params.enzymeConcNm}
                onChange={(e) =>
                  setParams((p) => ({ ...p, enzymeConcNm: Number(e.target.value) }))
                }
                className="w-full biolab-slider"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600">
                  Temperature (Opt: {profile.optimalTempC}°C)
                </span>
                <span className="font-mono font-semibold text-[#101B2B] tabular-nums">
                  {params.temperatureC} °C
                </span>
              </div>
              <input
                type="range"
                min={15}
                max={70}
                step={1}
                value={params.temperatureC}
                onChange={(e) =>
                  setParams((p) => ({ ...p, temperatureC: Number(e.target.value) }))
                }
                className="w-full biolab-slider"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600">Buffer pH (Opt: {profile.optimalPh})</span>
                <span className="font-mono font-semibold text-[#101B2B] tabular-nums">
                  {params.pH.toFixed(1)}
                </span>
              </div>
              <input
                type="range"
                min={3.0}
                max={11.0}
                step={0.1}
                value={params.pH}
                onChange={(e) => setParams((p) => ({ ...p, pH: Number(e.target.value) }))}
                className="w-full biolab-slider"
              />
            </div>

            {/* Inhibitor Controls */}
            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <div className="text-xs font-medium text-slate-600">Reversible Inhibitor</div>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'none', label: 'None' },
                    { id: 'competitive', label: 'Competitive' },
                    { id: 'noncompetitive', label: 'Noncompetitive' },
                    { id: 'uncompetitive', label: 'Uncompetitive' },
                  ] as { id: InhibitionType; label: string }[]
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setParams((p) => ({ ...p, inhibitionType: mode.id }))}
                    className={`rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                      params.inhibitionType === mode.id
                        ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
                        : 'border-slate-200 bg-[#F5F8FC] text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>

              {params.inhibitionType !== 'none' && (
                <div className="space-y-3 pt-1">
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-600">Inhibitor [I]</span>
                      <span className="font-mono font-semibold text-[#101B2B] tabular-nums">
                        {params.inhibitorConcMm.toFixed(2)} mM
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.2}
                      max={6.0}
                      step={0.2}
                      value={params.inhibitorConcMm}
                      onChange={(e) =>
                        setParams((p) => ({ ...p, inhibitorConcMm: Number(e.target.value) }))
                      }
                      className="w-full biolab-slider"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Stage */}
        <div className="xl:col-span-8 space-y-5">
          {/* Kinetic KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border border-slate-200 bg-white p-3.5">
              <div className="text-[11px] text-slate-500">Initial Velocity (v)</div>
              <div className="text-xl font-mono font-bold text-[#2563EB] tabular-nums mt-0.5">
                {summary.currentVelocity.toFixed(1)}{' '}
                <span className="text-xs font-normal text-slate-400">µM/min</span>
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5">
              <div className="text-[11px] text-slate-500">Apparent Vmax</div>
              <div className="text-xl font-mono font-bold text-[#101B2B] tabular-nums mt-0.5">
                {summary.apparentVmax.toFixed(1)}{' '}
                <span className="text-xs font-normal text-slate-400">µM/min</span>
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5">
              <div className="text-[11px] text-slate-500">Apparent Km</div>
              <div className="text-xl font-mono font-bold text-[#101B2B] tabular-nums mt-0.5">
                {summary.apparentKm.toFixed(2)}{' '}
                <span className="text-xs font-normal text-slate-400">mM</span>
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5">
              <div className="text-[11px] text-slate-500">Active-Site Integrity</div>
              <div className="text-xl font-mono font-bold text-[#16A34A] tabular-nums mt-0.5">
                {Math.round(summary.thermalActivityFactor * summary.phActivityFactor * 100)}%
              </div>
            </div>
          </div>

          {/* 3D Catalytic Active Site Viewport */}
          <EnzymeKinetics3DViewport
            enzymeName={profile.name}
            substrateConcMm={params.substrateConcMm}
            inhibitionType={params.inhibitionType}
            inhibitorConcMm={params.inhibitorConcMm}
            currentVelocity={summary.currentVelocity}
            apparentVmax={summary.apparentVmax}
            thermalActivityFactor={summary.thermalActivityFactor}
            phActivityFactor={summary.phActivityFactor}
          />

          {/* Michaelis-Menten & Lineweaver-Burk Charts */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-[#101B2B]">
                  {chartMode === 'mm'
                    ? 'Michaelis–Menten Velocity Curve: v = (Vmax × [S]) / (Km + [S])'
                    : 'Lineweaver–Burk Double-Reciprocal Plot: 1/v vs. 1/[S]'}
                </h3>
                <p className="text-xs text-slate-500">
                  Dashed slate line shows uninhibited baseline; solid blue curve shows active
                  condition.
                </p>
              </div>
              <div className="flex items-center gap-1 p-1 bg-[#F5F8FC] rounded-lg border border-slate-200">
                <button
                  type="button"
                  onClick={() => setChartMode('mm')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    chartMode === 'mm'
                      ? 'bg-white text-[#101B2B] shadow-sm'
                      : 'text-slate-600'
                  }`}
                >
                  Michaelis–Menten
                </button>
                <button
                  type="button"
                  onClick={() => setChartMode('lb')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    chartMode === 'lb'
                      ? 'bg-white text-[#101B2B] shadow-sm'
                      : 'text-slate-600'
                  }`}
                >
                  Lineweaver–Burk
                </button>
              </div>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                {chartMode === 'mm' ? (
                  <LineChart data={curve} margin={{ top: 10, right: 20, left: 4, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis
                      dataKey="substrateMm"
                      tick={{ fontSize: 11, fill: '#475569' }}
                      label={{ value: '[S] (mM)', position: 'insideBottom', offset: -4, fontSize: 11 }}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#475569' }}
                      label={{ value: 'v (µM/min)', angle: -90, position: 'insideLeft', fontSize: 11 }}
                    />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <ReferenceLine
                      x={Number(params.substrateConcMm.toFixed(1))}
                      stroke="#06B6D4"
                      strokeDasharray="3 3"
                    />
                    <Line
                      type="monotone"
                      dataKey="velocityBaseline"
                      name="Baseline (No Inhibitor)"
                      stroke="#94A3B8"
                      strokeDasharray="5 4"
                      strokeWidth={2}
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="velocityCondition"
                      name="Current Experimental Condition"
                      stroke="#2563EB"
                      strokeWidth={2.5}
                      dot={false}
                    />
                  </LineChart>
                ) : (
                  <LineChart
                    data={lineweaverData}
                    margin={{ top: 10, right: 20, left: 4, bottom: 8 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis
                      dataKey="invSubstrate"
                      tick={{ fontSize: 11, fill: '#475569' }}
                      label={{ value: '1/[S] (mM⁻¹)', position: 'insideBottom', offset: -4, fontSize: 11 }}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#475569' }}
                      label={{ value: '1/v (min/µM)', angle: -90, position: 'insideLeft', fontSize: 11 }}
                    />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Line
                      type="monotone"
                      dataKey="invVelocityBaseline"
                      name="Baseline 1/v"
                      stroke="#94A3B8"
                      strokeDasharray="5 4"
                      strokeWidth={2}
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="invVelocityCondition"
                      name="Current Condition 1/v"
                      stroke="#2563EB"
                      strokeWidth={2.5}
                      dot={false}
                    />
                  </LineChart>
                )}
              </ResponsiveContainer>
            </div>

            <div className="rounded-lg border border-slate-200 bg-[#F5F8FC] p-3.5 text-xs text-slate-700 leading-relaxed">
              <span className="font-semibold text-[#101B2B]">Kinetic Interpretation: </span>
              {summary.inhibitionNote}
            </div>

            {trials.length > 0 && (
              <div className="pt-2">
                <div className="text-xs font-semibold text-[#101B2B] mb-2">
                  Pinned Condition Comparison
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-1.5 pr-3">Trial</th>
                        <th className="py-1.5 pr-3">Temp / pH</th>
                        <th className="py-1.5 pr-3">v (µM/min)</th>
                        <th className="py-1.5 pr-3">App. Vmax</th>
                        <th className="py-1.5">App. Km (mM)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {trials.map((t) => (
                        <tr key={t.id}>
                          <td className="py-1.5 pr-3 font-medium text-[#101B2B]">{t.label}</td>
                          <td className="py-1.5 pr-3 font-mono text-slate-600 tabular-nums">
                            {t.tempC}°C / {t.pH.toFixed(1)}
                          </td>
                          <td className="py-1.5 pr-3 font-mono text-[#2563EB] tabular-nums">
                            {t.currentVelocity.toFixed(1)}
                          </td>
                          <td className="py-1.5 pr-3 font-mono tabular-nums">
                            {t.apparentVmax.toFixed(1)}
                          </td>
                          <td className="py-1.5 font-mono tabular-nums">
                            {t.apparentKm.toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          <AssessmentQuiz
            title="Experiment 3 Assessment: Enzyme Kinetics & Inhibition"
            questions={ENZYME_ASSESSMENT}
          />
        </div>
      </div>
    </div>
  );
}
