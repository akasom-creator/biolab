import { Dna, Flame, FlaskConical } from 'lucide-react';
import { ExperimentType, SavedExperimentSession } from '@/src/types/biolab';
import { DnaFingerprintingLab } from '@/src/modules/dna-fingerprinting/DnaFingerprintingLab';
import { PcrAmplificationLab } from '@/src/modules/pcr/PcrAmplificationLab';
import { EnzymeKineticsLab } from '@/src/modules/enzyme-kinetics/EnzymeKineticsLab';

interface VirtualLabHubProps {
  activeExperiment: ExperimentType;
  onSelectExperiment: (exp: ExperimentType) => void;
  onSaveSession: (session: SavedExperimentSession) => void;
}

const LAB_TABS: { id: ExperimentType; label: string; icon: typeof Dna }[] = [
  { id: 'dna-fingerprinting', label: 'DNA Fingerprinting & Southern Blot', icon: Dna },
  { id: 'pcr', label: 'PCR Amplification', icon: Flame },
  { id: 'enzyme-kinetics', label: 'Enzyme Kinetics', icon: FlaskConical },
];

export function VirtualLabHub({
  activeExperiment,
  onSelectExperiment,
  onSaveSession,
}: VirtualLabHubProps) {
  return (
    <div className="space-y-6">
      {/* Experiment Switcher Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <div className="text-xs font-semibold text-slate-500">
          Select Virtual Laboratory Experiment
        </div>
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F5F8FC] rounded-lg border border-slate-200">
          {LAB_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeExperiment === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectExperiment(tab.id)}
                className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#101B2B] text-white shadow-sm'
                    : 'text-slate-600 hover:text-[#101B2B]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {activeExperiment === 'dna-fingerprinting' && (
        <DnaFingerprintingLab onSaveSession={onSaveSession} />
      )}
      {activeExperiment === 'pcr' && <PcrAmplificationLab onSaveSession={onSaveSession} />}
      {activeExperiment === 'enzyme-kinetics' && (
        <EnzymeKineticsLab onSaveSession={onSaveSession} />
      )}
    </div>
  );
}
