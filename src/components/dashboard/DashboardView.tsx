import { useState } from 'react';
import { ArrowRight, Clock, Compass, FlaskConical } from 'lucide-react';
import { LEARNING_MODULES } from '@/src/lib/data/learningModules';
import {
  ExperimentType,
  ModuleProgressRecord,
  NavSection,
  SavedExperimentSession,
} from '@/src/types/biolab';

interface DashboardViewProps {
  onNavigate: (section: NavSection) => void;
  onLaunchExperiment: (exp: ExperimentType) => void;
  recentExperimentIds: string[];
  savedSessions: SavedExperimentSession[];
  moduleProgress: Record<string, ModuleProgressRecord>;
}

const EXPERIMENT_CATALOG: {
  id: ExperimentType;
  subject: string;
  title: string;
  summary: string;
  image?: string;
}[] = [
  {
    id: 'dna-fingerprinting',
    subject: 'Molecular Biology · Flagship Simulation',
    title: 'DNA Fingerprinting: Restriction Digestion to Southern Blotting',
    summary:
      'Cleave real DNA sequences with EcoRI, HindIII, BamHI, and EcoRV, separate fragments on an animated agarose gel, and hybridize labeled complementary probes.',
    image: '/src/assets/images/visual_dna_helix_lab_1796752069786.jpg',
  },
  {
    id: 'pcr',
    subject: 'Molecular Biology · Thermal Cycling',
    title: 'PCR Laboratory: Amplifying DNA',
    summary:
      'Control denaturation, primer annealing, and Taq extension temperatures across 10–40 cycles and compare N = N₀ × 2ⁿ against reagent-limited curves.',
  },
  {
    id: 'enzyme-kinetics',
    subject: 'Biochemistry · Catalysis & Inhibition',
    title: 'Enzyme Kinetics: Understanding Reaction Rates',
    summary:
      'Manipulate [S], [E], temperature, pH, and competitive, noncompetitive, or uncompetitive inhibitors with live Michaelis–Menten and 3D active-site models.',
    image: '/src/assets/images/visual_enzyme_catalysis_1796752071459.jpg',
  },
];

export function DashboardView({
  onNavigate,
  onLaunchExperiment,
  recentExperimentIds,
  savedSessions,
  moduleProgress,
}: DashboardViewProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const completedModulesCount = Object.values(moduleProgress).filter(
    (m) => m.completed,
  ).length;

  const recentExperiments = recentExperimentIds
    .map((id) => EXPERIMENT_CATALOG.find((e) => e.id === id))
    .filter((item): item is (typeof EXPERIMENT_CATALOG)[number] => Boolean(item));

  return (
    <div className="space-y-8">
      {/* Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <div className="text-xs font-semibold text-[#2563EB] tracking-wide">
              BioLab Interactive · Virtual Molecular & Biochemical Laboratory
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold text-[#101B2B] tracking-tight text-balance">
              From Theory to Experimentation.
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
              Explore biochemistry, molecular biology, and genetics through interactive 3D molecular
              visualizations, deterministic laboratory simulations, and real-time quantitative
              analysis—designed to complement hands-on laboratory training.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onLaunchExperiment('dna-fingerprinting')}
              className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              <FlaskConical className="w-4 h-4" />
              Enter Virtual Laboratory
            </button>
            <button
              type="button"
              onClick={() => onNavigate('explore')}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-[#F5F8FC] px-4 py-2.5 text-sm font-medium text-[#101B2B] hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              <Compass className="w-4 h-4 text-[#2563EB]" />
              Explore Sciences
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 min-h-[240px] bg-[#101B2B] relative">
          {!heroImgFailed ? (
            <img
              src="/src/assets/images/hero_biolab_workbench_1796752070904.jpg"
              alt="BioLab Interactive virtual molecular biology workbench"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-slate-300">
              <FlaskConical className="w-10 h-10 text-[#06B6D4] mb-2" />
              <div className="text-sm font-semibold text-white">BioLab Bench Environment</div>
              <div className="text-xs text-slate-400 mt-1">
                Electrophoresis · Thermal Cycling · Spectrophotometry
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Actual Application Metrics Strip (Zero Fabricated Numbers) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Virtual Lab Simulations</div>
          <div className="text-2xl font-mono font-bold text-[#101B2B] tabular-nums mt-1">
            {EXPERIMENT_CATALOG.length}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">RFLP · PCR · Kinetics</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Curriculum Modules</div>
          <div className="text-2xl font-mono font-bold text-[#101B2B] tabular-nums mt-1">
            {LEARNING_MODULES.length}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">3 core disciplines</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Modules Completed</div>
          <div className="text-2xl font-mono font-bold text-[#16A34A] tabular-nums mt-1">
            {completedModulesCount} / {LEARNING_MODULES.length}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Recorded in session</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Saved Experiment Runs</div>
          <div className="text-2xl font-mono font-bold text-[#2563EB] tabular-nums mt-1">
            {savedSessions.length}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Ready to export</div>
        </div>
      </section>

      {/* Featured Experiments */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-[#101B2B]">Featured Virtual Experiments</h2>
            <p className="text-sm text-slate-600">
              Computational simulations with live 3D molecular views and quantitative data plots.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {EXPERIMENT_CATALOG.map((exp) => (
            <div
              key={exp.id}
              className="rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="h-40 bg-[#101B2B] overflow-hidden">
                  {exp.image ? (
                    <img
                      src={exp.image}
                      alt={exp.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center p-4 bg-[#101B2B]">
                      {/* Custom SVG thermal cycling curve illustration for PCR */}
                      <svg viewBox="0 0 260 110" className="w-full h-full" aria-hidden="true">
                        <path
                          d="M 15 90 L 45 20 L 75 20 L 95 72 L 125 72 L 145 45 L 175 45 L 195 20 L 225 20 L 245 72"
                          fill="none"
                          stroke="#06B6D4"
                          strokeWidth="3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <text x="45" y="14" fill="#93C5FD" fontSize="9" fontFamily="IBM Plex Mono">
                          95°C Denature
                        </text>
                        <text x="92" y="88" fill="#67E8F9" fontSize="9" fontFamily="IBM Plex Mono">
                          56°C Anneal
                        </text>
                        <text x="142" y="38" fill="#86EFAC" fontSize="9" fontFamily="IBM Plex Mono">
                          72°C Extend
                        </text>
                      </svg>
                    </div>
                  )}
                </div>
                <div className="p-5 space-y-2">
                  <div className="text-xs font-medium text-[#2563EB]">{exp.subject}</div>
                  <h3 className="text-base font-bold text-[#101B2B] leading-snug">{exp.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{exp.summary}</p>
                </div>
              </div>
              <div className="px-5 pb-5 pt-1">
                <button
                  type="button"
                  onClick={() => onLaunchExperiment(exp.id)}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#101B2B] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors"
                >
                  Open Simulation
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Recently Accessed & Learning Progress */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-[#101B2B]">Recently Accessed Labs</h3>
            <Clock className="w-4 h-4 text-slate-400" />
          </div>
          {recentExperiments.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">
              No laboratory simulations opened yet in this session. Select any experiment above to
              begin.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentExperiments.map((exp) => (
                <div key={exp.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-medium text-[#101B2B]">{exp.title}</div>
                    <div className="text-xs text-slate-500">{exp.subject}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onLaunchExperiment(exp.id)}
                    className="text-xs font-semibold text-[#2563EB] hover:underline whitespace-nowrap shrink-0"
                  >
                    Resume
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-[#101B2B]">Available Subject Modules</h3>
            <button
              type="button"
              onClick={() => onNavigate('explore')}
              className="text-xs font-semibold text-[#2563EB] hover:underline"
            >
              Browse All
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {LEARNING_MODULES.slice(0, 4).map((mod) => {
              const prog = moduleProgress[mod.id];
              return (
                <div key={mod.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-medium text-[#101B2B]">{mod.title}</div>
                    <div className="text-xs text-slate-500">
                      {mod.subject} · {mod.difficulty} · {mod.estimatedMinutes} min
                    </div>
                  </div>
                  <span
                    className={`text-xs font-mono whitespace-nowrap shrink-0 ${
                      prog?.completed ? 'text-[#16A34A] font-semibold' : 'text-slate-400'
                    }`}
                  >
                    {prog?.completed ? 'Completed' : 'Not started'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
