import { useState } from 'react';
import { CheckCircle2, ExternalLink, Trash2 } from 'lucide-react';
import { calculatePrimerTm } from '@/src/lib/calculations/pcrEngine';
import { LEARNING_MODULES } from '@/src/lib/data/learningModules';
import { getPersistenceStatus } from '@/src/lib/supabase/client';
import {
  ModuleProgressRecord,
  SavedExperimentSession,
} from '@/src/types/biolab';

export function LearningResourcesView() {
  // Interactive Bench Calculators
  const [primerInput, setPrimerInput] = useState('ACACAACTGTGTTCACTAGC');
  const [c1, setC1] = useState(10);
  const [c2, setC2] = useState(2);
  const [v2, setV2] = useState(50);

  const cleanPrimer = primerInput.toUpperCase().replace(/[^ATGC]/g, '');
  const calculatedTm = calculatePrimerTm(cleanPrimer);
  const gcPct = cleanPrimer.length
    ? (
        (cleanPrimer.split('').filter((b) => b === 'G' || b === 'C').length /
          cleanPrimer.length) *
        100
      ).toFixed(1)
    : '0.0';
  const v1Needed = c1 > 0 ? ((c2 * v2) / c1).toFixed(2) : '0.00';

  const REFERENCES = [
    {
      title: 'NCBI Bookshelf — Molecular Biology of the Cell',
      domain: 'Molecular Biology & Genetics',
      url: 'https://www.ncbi.nlm.nih.gov/books/NBK21054/',
      description: 'Peer-reviewed university reference on DNA replication, transcription, and recombination.',
    },
    {
      title: 'Cold Spring Harbor — Dolan DNA Learning Center',
      domain: 'Gel Electrophoresis & RFLP',
      url: 'https://dnalc.cshl.edu/',
      description: 'Educational protocols and background for restriction analysis, PCR, and Southern blotting.',
    },
    {
      title: 'RCSB PDB-101 — Molecular Explorations',
      domain: 'Biochemistry & Enzyme Structure',
      url: 'https://pdb101.rcsb.org/',
      description: 'Structural biology resources illustrating enzyme active sites, allosteric regulation, and DNA geometry.',
    },
    {
      title: 'Addgene Molecular Biology Protocol Guides',
      domain: 'Laboratory Protocols',
      url: 'https://www.addgene.org/protocols/',
      description: 'Standardized wet-lab bench protocols for restriction digests, agarose gels, and diagnostic PCR.',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <h1 className="text-2xl font-bold text-[#101B2B]">Learning Resources & Bench Calculators</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Interactive laboratory preparation tools paired with peer-reviewed scientific references.
        </p>
      </div>

      {/* Live Calculators */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div>
            <h2 className="text-base font-bold text-[#101B2B]">
              Oligonucleotide Primer Tm & GC% Calculator
            </h2>
            <p className="text-xs text-slate-500">
              Computes Wallace melting temperature Tm = 2(A+T) + 4(G+C) for 14–24 nt primers.
            </p>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Primer Sequence (5′→3′, A/T/G/C)
            </label>
            <input
              type="text"
              value={primerInput}
              onChange={(e) => setPrimerInput(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-[#F5F8FC] px-3 py-2 font-mono text-xs text-[#101B2B]"
            />
          </div>
          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="rounded-lg border border-slate-200 bg-[#F5F8FC] p-3">
              <div className="text-slate-500">Length</div>
              <div className="font-mono font-bold text-[#101B2B] tabular-nums mt-0.5">
                {cleanPrimer.length} nt
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-[#F5F8FC] p-3">
              <div className="text-slate-500">GC Content</div>
              <div className="font-mono font-bold text-[#101B2B] tabular-nums mt-0.5">
                {gcPct}%
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-[#F5F8FC] p-3">
              <div className="text-slate-500">Wallace Tm</div>
              <div className="font-mono font-bold text-[#2563EB] tabular-nums mt-0.5">
                {calculatedTm} °C
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div>
            <h2 className="text-base font-bold text-[#101B2B]">
              Stock Solution Dilution Calculator (C₁V₁ = C₂V₂)
            </h2>
            <p className="text-xs text-slate-500">
              Compute aliquot volume V₁ needed from stock concentration C₁.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block text-slate-600 mb-1">Stock C₁ (mM/×)</label>
              <input
                type="number"
                min={0.1}
                step={0.5}
                value={c1}
                onChange={(e) => setC1(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 bg-[#F5F8FC] px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1">Target C₂</label>
              <input
                type="number"
                min={0.01}
                step={0.1}
                value={c2}
                onChange={(e) => setC2(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 bg-[#F5F8FC] px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1">Final V₂ (µL)</label>
              <input
                type="number"
                min={1}
                step={5}
                value={v2}
                onChange={(e) => setV2(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 bg-[#F5F8FC] px-3 py-2 font-mono"
              />
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-[#F5F8FC] p-3 text-xs flex justify-between items-center">
            <span className="text-slate-600">Required Stock Volume (V₁) + Buffer:</span>
            <span className="font-mono font-bold text-[#101B2B] tabular-nums">
              {v1Needed} µL stock + {Math.max(0, v2 - Number(v1Needed)).toFixed(2)} µL buffer
            </span>
          </div>
        </div>
      </div>

      {/* Scientific References */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <h2 className="text-base font-bold text-[#101B2B]">
          Credible Educational References
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {REFERENCES.map((ref) => (
            <a
              key={ref.title}
              href={ref.url}
              target="_blank"
              rel="noreferrer"
              className="rounded-lg border border-slate-200 bg-[#F5F8FC] p-4 hover:border-[#2563EB] transition-colors flex flex-col justify-between gap-2"
            >
              <div>
                <div className="text-[11px] font-medium text-[#2563EB]">{ref.domain}</div>
                <div className="text-sm font-bold text-[#101B2B] mt-0.5 flex items-center justify-between gap-2">
                  <span>{ref.title}</span>
                  <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </div>
                <p className="text-xs text-slate-600 mt-1">{ref.description}</p>
              </div>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

interface MyProgressViewProps {
  moduleProgress: Record<string, ModuleProgressRecord>;
  savedSessions: SavedExperimentSession[];
  onClearAllData: () => void;
}

export function MyProgressView({
  moduleProgress,
  savedSessions,
  onClearAllData,
}: MyProgressViewProps) {
  const persistence = getPersistenceStatus();
  const completedCount = Object.values(moduleProgress).filter((m) => m.completed).length;

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#101B2B]">My Learning Progress</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Track completed theory modules, assessment performance, and persisted lab runs.
          </p>
        </div>

        <button
          type="button"
          onClick={onClearAllData}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 whitespace-nowrap shrink-0"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Clear Local Data
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Curriculum Completion</div>
          <div className="text-2xl font-mono font-bold text-[#101B2B] tabular-nums mt-1">
            {completedCount} / {LEARNING_MODULES.length}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Saved Lab Sessions</div>
          <div className="text-2xl font-mono font-bold text-[#2563EB] tabular-nums mt-1">
            {savedSessions.length}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Storage Backend</div>
          <div className="text-sm font-semibold text-[#101B2B] mt-2">
            {persistence.endpointLabel}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
        <h2 className="text-base font-bold text-[#101B2B]">Module Assessment Status</h2>
        <div className="divide-y divide-slate-100">
          {LEARNING_MODULES.map((mod) => {
            const rec = moduleProgress[mod.id];
            return (
              <div
                key={mod.id}
                className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm"
              >
                <div>
                  <div className="font-semibold text-[#101B2B]">{mod.title}</div>
                  <div className="text-xs text-slate-500">{mod.subject}</div>
                </div>
                <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
                  {rec?.completed ? (
                    <span className="inline-flex items-center gap-1.5 text-[#16A34A] font-semibold">
                      <CheckCircle2 className="w-4 h-4" />
                      Score: {rec.quizScore ?? 0}/{rec.totalQuestions}
                    </span>
                  ) : (
                    <span className="text-slate-400">Not completed</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function AboutBioLabView() {
  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="text-xs font-semibold text-[#2563EB]">
          STEM For Tomorrow 2026 · Biology & Healthcare / Computer Science Track
        </div>
        <h1 className="text-2xl font-bold text-[#101B2B]">About BioLab Interactive</h1>
        <p className="text-sm text-slate-700 leading-relaxed max-w-3xl">
          BioLab Interactive bridges theoretical textbook biology and physical laboratory workflows
          through deterministic computational simulations, interactive 3D molecular renderings,
          and quantitative data visualization.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div className="rounded-lg border border-slate-200 bg-[#F5F8FC] p-4 space-y-2">
            <h2 className="text-sm font-bold text-[#101B2B]">
              Educational Scope & Limitations
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              BioLab Interactive is designed to complement physical laboratory training, not replace
              wet-lab instrumentation. All biochemical and molecular models clearly state their
              simplifying assumptions: semi-logarithmic agarose mobility, idealized vs. logistic PCR
              plateau kinetics, steady-state Michaelis–Menten velocity assumptions, and classical RFLP
              workflows contrasted with modern forensic STR profiling.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-[#F5F8FC] p-4 space-y-2">
            <h2 className="text-sm font-bold text-[#101B2B]">
              Computational Architecture & Transparency
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              All restriction site matching, fragment cleavage, complementary probe hybridization,
              Wallace Tm estimates, PCR amplification series, and Michaelis–Menten kinetics are
              computed deterministically in modular TypeScript engines. Anonymous browser storage
              works out-of-the-box with an optional PostgreSQL/Supabase schema provided for
              authenticated deployments. AI coding assistance and procedural 3D graphics tools were
              used in constructing this hackathon submission.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
