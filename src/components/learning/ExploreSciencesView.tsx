import { useState } from 'react';
import { CheckCircle2, FlaskConical } from 'lucide-react';
import { LEARNING_MODULES } from '@/src/lib/data/learningModules';
import {
  ExperimentType,
  LearningModule,
  ModuleProgressRecord,
  SubjectArea,
} from '@/src/types/biolab';
import { DnaHelix3DViewport } from '@/src/components/visualizations/DnaHelix3DViewport';
import { AssessmentQuiz } from '@/src/components/learning/AssessmentQuiz';

interface ExploreSciencesViewProps {
  moduleProgress: Record<string, ModuleProgressRecord>;
  onRecordModuleProgress: (record: ModuleProgressRecord) => void;
  onLaunchExperiment: (exp: ExperimentType) => void;
}

export function ExploreSciencesView({
  moduleProgress,
  onRecordModuleProgress,
  onLaunchExperiment,
}: ExploreSciencesViewProps) {
  const [subjectFilter, setSubjectFilter] = useState<'All' | SubjectArea>('All');
  const [selectedModuleId, setSelectedModuleId] = useState<string>(LEARNING_MODULES[0].id);

  // Interactive inline sandbox states for module visualizations
  const [inlineSubstrate, setInlineSubstrate] = useState(3.0);
  const [parent1, setParent1] = useState<'AA' | 'Aa' | 'aa'>('Aa');
  const [parent2, setParent2] = useState<'AA' | 'Aa' | 'aa'>('Aa');

  const filteredModules =
    subjectFilter === 'All'
      ? LEARNING_MODULES
      : LEARNING_MODULES.filter((m) => m.subject === subjectFilter);

  const activeModule: LearningModule =
    LEARNING_MODULES.find((m) => m.id === selectedModuleId) ?? filteredModules[0];

  const handleMarkCompleted = (score: number | null, total: number) => {
    onRecordModuleProgress({
      moduleId: activeModule.id,
      completed: true,
      quizScore: score,
      totalQuestions: total,
      updatedAt: new Date().toISOString(),
    });
  };

  // Inline Punnett helper
  const alleles1 = parent1.split('');
  const alleles2 = parent2.split('');
  const punnettCells = alleles1.flatMap((a1) =>
    alleles2.map((a2) => [a1, a2].sort().join('')),
  );

  return (
    <div className="space-y-6">
      {/* Subject Filter Header */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#101B2B]">Explore Sciences</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Structured university-level theory paired with interactive visualizations and assessments.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F5F8FC] rounded-lg border border-slate-200">
          {(['All', 'Biochemistry', 'Molecular Biology', 'Genetics'] as const).map((subj) => (
            <button
              key={subj}
              type="button"
              onClick={() => {
                setSubjectFilter(subj);
                const first =
                  subj === 'All'
                    ? LEARNING_MODULES[0]
                    : LEARNING_MODULES.find((m) => m.subject === subj);
                if (first) setSelectedModuleId(first.id);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                subjectFilter === subj
                  ? 'bg-white text-[#101B2B] shadow-sm'
                  : 'text-slate-600 hover:text-[#101B2B]'
              }`}
            >
              {subj}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Module List */}
        <div className="lg:col-span-4 space-y-2.5">
          {filteredModules.map((mod) => {
            const active = mod.id === activeModule.id;
            const prog = moduleProgress[mod.id];
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => setSelectedModuleId(mod.id)}
                className={`w-full rounded-xl border p-4 text-left transition-colors ${
                  active
                    ? 'border-[#2563EB] bg-white shadow-sm'
                    : 'border-slate-200 bg-white/70 hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span>
                    {mod.subject} · {mod.difficulty}
                  </span>
                  {prog?.completed && (
                    <span className="inline-flex items-center gap-1 text-[#16A34A] font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Done
                    </span>
                  )}
                </div>
                <div className="text-sm font-bold text-[#101B2B] mt-1">{mod.title}</div>
                <div className="text-xs text-slate-600 mt-1 line-clamp-2">{mod.subtitle}</div>
              </button>
            );
          })}
        </div>

        {/* Right Module Content Reader */}
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="text-xs font-medium text-[#2563EB]">
                  {activeModule.subject} · {activeModule.difficulty} · {activeModule.estimatedMinutes}{' '}
                  min
                </div>
                <h2 className="text-2xl font-bold text-[#101B2B] mt-1">{activeModule.title}</h2>
                <p className="text-sm text-slate-600 mt-1">{activeModule.subtitle}</p>
              </div>
              {activeModule.linkedExperiment && (
                <button
                  type="button"
                  onClick={() => onLaunchExperiment(activeModule.linkedExperiment!)}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
                >
                  <FlaskConical className="w-3.5 h-3.5" />
                  Launch Virtual Lab
                </button>
              )}
            </div>

            {/* Introduction & Learning Objectives */}
            <div className="space-y-3">
              <p className="text-sm text-slate-700 leading-relaxed">{activeModule.introduction}</p>
              <div className="rounded-lg border border-slate-200 bg-[#F5F8FC] p-4 space-y-2">
                <div className="text-xs font-semibold text-[#101B2B]">Learning Objectives</div>
                <ul className="list-disc pl-5 space-y-1 text-xs text-slate-700">
                  {activeModule.objectives.map((obj) => (
                    <li key={obj}>{obj}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Scientific Explanation */}
            <div className="space-y-4">
              {activeModule.explanationSections.map((sec) => (
                <div key={sec.heading} className="space-y-1.5">
                  <h3 className="text-base font-semibold text-[#101B2B]">{sec.heading}</h3>
                  <p className="text-sm text-slate-700 leading-relaxed">{sec.body}</p>
                  {sec.formula && (
                    <div className="rounded-lg bg-[#101B2B] px-4 py-2.5 font-mono text-xs text-cyan-300">
                      {sec.formula}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Interactive Module Visualization */}
            <div className="space-y-2 pt-2">
              <div className="text-xs font-semibold text-[#101B2B]">
                Interactive Concept Visualization
              </div>

              {(activeModule.interactiveVisualizationType === 'dna-helix' ||
                activeModule.interactiveVisualizationType === 'gel-separation' ||
                activeModule.interactiveVisualizationType === 'pcr-cycling') && (
                <DnaHelix3DViewport
                  sequence="ATGCGATCGAATTCGCTAGCATGC"
                  mode={
                    activeModule.interactiveVisualizationType === 'gel-separation'
                      ? 'cleavage'
                      : activeModule.interactiveVisualizationType === 'pcr-cycling'
                        ? 'denatured'
                        : 'duplex'
                  }
                  highlightStart={8}
                  highlightLength={6}
                  cutOffset={9}
                  label={activeModule.title}
                  heightClass="h-[290px]"
                />
              )}

              {activeModule.interactiveVisualizationType === 'enzyme-curve' && (
                <div className="rounded-xl border border-slate-200 bg-[#F5F8FC] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[#101B2B]">
                      Interactive Michaelis–Menten Explorer (Vmax = 50 µM/min, Km = 2.0 mM)
                    </span>
                    <span className="font-mono font-semibold text-[#2563EB] tabular-nums">
                      [S] = {inlineSubstrate.toFixed(1)} mM → v ={' '}
                      {((50 * inlineSubstrate) / (2.0 + inlineSubstrate)).toFixed(2)} µM/min
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.2}
                    max={12}
                    step={0.2}
                    value={inlineSubstrate}
                    onChange={(e) => setInlineSubstrate(Number(e.target.value))}
                    className="w-full biolab-slider"
                  />
                  <div className="w-full h-3 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className="h-full bg-[#2563EB] transition-all duration-150"
                      style={{
                        width: `${Math.min(100, (((50 * inlineSubstrate) / (2.0 + inlineSubstrate)) / 50) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              {activeModule.interactiveVisualizationType === 'inheritance-punnett' && (
                <div className="rounded-xl border border-slate-200 bg-[#F5F8FC] p-4 space-y-4">
                  <div className="flex flex-wrap items-center gap-4 text-xs">
                    <label className="flex items-center gap-2">
                      <span className="font-medium text-slate-700">Parent 1 Genotype:</span>
                      <select
                        value={parent1}
                        onChange={(e) => setParent1(e.target.value as 'AA' | 'Aa' | 'aa')}
                        className="rounded border border-slate-300 bg-white px-2 py-1 font-mono"
                      >
                        <option value="AA">AA (EcoRI+/+)</option>
                        <option value="Aa">Aa (EcoRI+/-)</option>
                        <option value="aa">aa (EcoRI-/-)</option>
                      </select>
                    </label>
                    <label className="flex items-center gap-2">
                      <span className="font-medium text-slate-700">Parent 2 Genotype:</span>
                      <select
                        value={parent2}
                        onChange={(e) => setParent2(e.target.value as 'AA' | 'Aa' | 'aa')}
                        className="rounded border border-slate-300 bg-white px-2 py-1 font-mono"
                      >
                        <option value="AA">AA (EcoRI+/+)</option>
                        <option value="Aa">Aa (EcoRI+/-)</option>
                        <option value="aa">aa (EcoRI-/-)</option>
                      </select>
                    </label>
                  </div>
                  <div className="grid grid-cols-2 gap-2 max-w-xs font-mono text-xs">
                    {punnettCells.map((geno, i) => (
                      <div
                        key={i}
                        className="rounded-lg border border-slate-200 bg-white p-3 text-center"
                      >
                        <div className="font-bold text-[#101B2B]">{geno}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {geno === 'Aa'
                            ? '3 codominant RFLP bands'
                            : geno === 'AA'
                              ? '2 cleaved bands'
                              : '1 uncut band'}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Terminology & Applications */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="rounded-lg border border-slate-200 bg-[#F5F8FC] p-4 space-y-2">
                <div className="text-xs font-semibold text-[#101B2B]">Key Terminology</div>
                <dl className="space-y-2 text-xs">
                  {activeModule.terminology.map((item) => (
                    <div key={item.term}>
                      <dt className="font-semibold text-[#101B2B]">{item.term}</dt>
                      <dd className="text-slate-600">{item.definition}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <div className="rounded-lg border border-slate-200 bg-[#F5F8FC] p-4 space-y-2">
                <div className="text-xs font-semibold text-[#101B2B]">Practical Applications</div>
                <ul className="list-disc pl-4 space-y-1.5 text-xs text-slate-700">
                  {activeModule.applications.map((app) => (
                    <li key={app}>{app}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <AssessmentQuiz
            key={activeModule.id}
            title={`Module Check: ${activeModule.title}`}
            questions={activeModule.assessment}
            onComplete={(score, total) => handleMarkCompleted(score, total)}
          />
        </div>
      </div>
    </div>
  );
}
