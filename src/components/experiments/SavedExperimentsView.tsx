import { useState } from 'react';
import { ArrowRight, Download, Trash2 } from 'lucide-react';
import { exportSessionsJson } from '@/src/lib/utils/reportExport';
import { ExperimentType, SavedExperimentSession } from '@/src/types/biolab';

interface SavedExperimentsViewProps {
  sessions: SavedExperimentSession[];
  onDeleteSession: (id: string) => void;
  onLaunchExperiment: (exp: ExperimentType) => void;
}

export function SavedExperimentsView({
  sessions,
  onDeleteSession,
  onLaunchExperiment,
}: SavedExperimentsViewProps) {
  const [compareIds, setCompareIds] = useState<string[]>([]);

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const comparedSessions = sessions.filter((s) => compareIds.includes(s.id));

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#101B2B]">Experiments & Saved Runs</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Review saved simulation parameters, compare runs side-by-side, or export session data.
          </p>
        </div>

        {sessions.length > 0 && (
          <button
            type="button"
            onClick={() => exportSessionsJson(sessions)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-[#F5F8FC] px-3.5 py-2 text-xs font-semibold text-[#101B2B] hover:bg-slate-100 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Export All JSON
          </button>
        )}
      </div>

      {/* Side-by-side Comparison Matrix */}
      {comparedSessions.length === 2 && (
        <div className="rounded-xl border border-[#2563EB]/40 bg-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#101B2B]">
              Side-by-Side Experiment Comparison
            </h2>
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="text-xs text-slate-500 hover:text-[#101B2B]"
            >
              Clear Comparison
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {comparedSessions.map((sess) => (
              <div
                key={sess.id}
                className="rounded-lg border border-slate-200 bg-[#F5F8FC] p-4 space-y-2 text-xs"
              >
                <div className="font-bold text-[#101B2B]">{sess.title}</div>
                <div className="text-slate-500">
                  {new Date(sess.createdAt).toLocaleString()}
                </div>
                <div className="pt-2 border-t border-slate-200 space-y-1">
                  {Object.entries(sess.resultsSummary).map(([k, v]) => (
                    <div key={k} className="flex justify-between">
                      <span className="text-slate-600">{k}</span>
                      <span className="font-mono font-semibold text-[#101B2B]">{v}</span>
                    </div>
                  ))}
                </div>
                <p className="text-slate-600 pt-1 leading-relaxed">{sess.notes}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Saved Sessions List */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        {sessions.length === 0 ? (
          <div className="py-10 text-center space-y-3">
            <div className="text-base font-semibold text-[#101B2B]">
              No Saved Experiment Runs Yet
            </div>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Run any simulation in the Virtual Laboratory and click “Save Run” to store parameters,
              results, and interpretations here.
            </p>
            <button
              type="button"
              onClick={() => onLaunchExperiment('dna-fingerprinting')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Open Virtual Laboratory
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {sessions.map((sess) => {
              const isComparing = compareIds.includes(sess.id);
              return (
                <div
                  key={sess.id}
                  className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-[#101B2B]">{sess.title}</span>
                      <span className="text-xs text-slate-400">·</span>
                      <span className="text-xs font-mono text-slate-500">
                        {new Date(sess.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                      {Object.entries(sess.resultsSummary).map(([k, v]) => (
                        <span key={k}>
                          {k}: <strong className="font-mono text-[#101B2B]">{v}</strong>
                        </span>
                      ))}
                    </div>
                    <p className="text-xs text-slate-500 line-clamp-2">{sess.notes}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleCompare(sess.id)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        isComparing
                          ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {isComparing ? 'Selected' : 'Compare'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onLaunchExperiment(sess.experimentType)}
                      className="rounded-lg border border-slate-200 bg-[#F5F8FC] px-3 py-1.5 text-xs font-medium text-[#101B2B] hover:bg-slate-100 whitespace-nowrap"
                    >
                      Open Lab
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSession(sess.id)}
                      aria-label={`Delete ${sess.title}`}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:text-rose-600 hover:border-rose-200"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
