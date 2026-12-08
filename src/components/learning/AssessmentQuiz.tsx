import { useState } from 'react';
import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { AssessmentQuestion } from '@/src/types/biolab';

interface AssessmentQuizProps {
  title?: string;
  questions: AssessmentQuestion[];
  onComplete?: (score: number, total: number) => void;
}

export function AssessmentQuiz({
  title = 'Knowledge & Interpretation Check',
  questions,
  onComplete,
}: AssessmentQuizProps) {
  const [selected, setSelected] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const answeredCount = Object.keys(selected).length;
  const correctCount = questions.filter((q) => selected[q.id] === q.correctIndex).length;

  const handleSubmit = () => {
    setSubmitted(true);
    if (onComplete) {
      onComplete(correctCount, questions.length);
    }
  };

  const handleReset = () => {
    setSelected({});
    setSubmitted(false);
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-lg font-semibold text-[#101B2B]">{title}</h3>
          <p className="text-sm text-slate-600">
            Verify conceptual understanding of the experimental mechanics and results.
          </p>
        </div>
        {submitted && (
          <div className="font-mono text-sm font-semibold text-[#101B2B] tabular-nums">
            Score: {correctCount} / {questions.length} (
            {Math.round((correctCount / Math.max(1, questions.length)) * 100)}%)
          </div>
        )}
      </div>

      <div className="space-y-6">
        {questions.map((q, qIdx) => {
          const chosen = selected[q.id];
          return (
            <div key={q.id} className="space-y-3">
              <p className="text-sm font-medium text-[#101B2B]">
                {qIdx + 1}. {q.prompt}
              </p>
              <div className="grid grid-cols-1 gap-2">
                {q.options.map((opt, optIdx) => {
                  const isChosen = chosen === optIdx;
                  const isCorrect = optIdx === q.correctIndex;

                  let buttonStyle =
                    'border-slate-200 bg-[#F5F8FC] text-slate-800 hover:border-slate-300';
                  if (submitted) {
                    if (isCorrect) {
                      buttonStyle = 'border-[#16A34A] bg-emerald-50 text-emerald-950';
                    } else if (isChosen && !isCorrect) {
                      buttonStyle = 'border-rose-400 bg-rose-50 text-rose-950';
                    } else {
                      buttonStyle = 'border-slate-200 bg-white text-slate-500';
                    }
                  } else if (isChosen) {
                    buttonStyle = 'border-[#2563EB] bg-blue-50 text-[#101B2B]';
                  }

                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={submitted}
                      onClick={() => setSelected((prev) => ({ ...prev, [q.id]: optIdx }))}
                      className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-2.5 text-left text-sm transition-colors ${buttonStyle}`}
                    >
                      <span>{opt}</span>
                      {submitted && isCorrect && (
                        <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
                      )}
                      {submitted && isChosen && !isCorrect && (
                        <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
              {submitted && (
                <div className="rounded-lg bg-[#F5F8FC] border border-slate-200 px-4 py-2.5 text-xs text-slate-700 leading-relaxed">
                  <span className="font-semibold text-[#101B2B]">Explanation: </span>
                  {q.explanation}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-2">
        {!submitted ? (
          <button
            type="button"
            disabled={answeredCount < questions.length}
            onClick={handleSubmit}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-[#2563EB] text-white hover:bg-blue-700 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
          >
            Check Answers ({answeredCount}/{questions.length})
          </button>
        ) : (
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium border border-slate-200 bg-white text-[#101B2B] hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
            Retry Questions
          </button>
        )}
      </div>
    </div>
  );
}
