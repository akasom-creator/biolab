import { useEffect, useState } from 'react';
import {
  clearAllLocalLabData,
  deleteExperimentSession,
  loadModuleProgress,
  loadRecentExperiments,
  loadSavedSessions,
  recordRecentExperimentAccess,
  saveExperimentSession,
  saveModuleProgressRecord,
} from '@/src/lib/supabase/client';
import {
  ExperimentType,
  ModuleProgressRecord,
  NavSection,
  SavedExperimentSession,
} from '@/src/types/biolab';
import { SidebarLayout } from '@/src/components/layout/SidebarLayout';
import { DashboardView } from '@/src/components/dashboard/DashboardView';
import { ExploreSciencesView } from '@/src/components/learning/ExploreSciencesView';
import { VirtualLabHub } from '@/src/components/laboratory/VirtualLabHub';
import { SavedExperimentsView } from '@/src/components/experiments/SavedExperimentsView';
import {
  AboutBioLabView,
  LearningResourcesView,
  MyProgressView,
} from '@/src/components/learning/ResourcesProgressAboutViews';

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [activeExperiment, setActiveExperiment] =
    useState<ExperimentType>('dna-fingerprinting');

  const [savedSessions, setSavedSessions] = useState<SavedExperimentSession[]>(() =>
    loadSavedSessions(),
  );
  const [moduleProgress, setModuleProgress] = useState<
    Record<string, ModuleProgressRecord>
  >(() => loadModuleProgress());
  const [recentExperiments, setRecentExperiments] = useState<string[]>(() =>
    loadRecentExperiments(),
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeSection]);

  const handleLaunchExperiment = (exp: ExperimentType) => {
    setActiveExperiment(exp);
    setActiveSection('laboratory');
    setRecentExperiments(recordRecentExperimentAccess(exp));
  };

  const handleSelectExperimentInLab = (exp: ExperimentType) => {
    setActiveExperiment(exp);
    setRecentExperiments(recordRecentExperimentAccess(exp));
  };

  const handleSaveSession = (session: SavedExperimentSession) => {
    setSavedSessions(saveExperimentSession(session));
  };

  const handleDeleteSession = (id: string) => {
    setSavedSessions(deleteExperimentSession(id));
  };

  const handleRecordModuleProgress = (record: ModuleProgressRecord) => {
    setModuleProgress(saveModuleProgressRecord(record));
  };

  const handleClearAllData = () => {
    clearAllLocalLabData();
    setSavedSessions([]);
    setModuleProgress({});
    setRecentExperiments([]);
  };

  return (
    <SidebarLayout activeSection={activeSection} onNavigate={setActiveSection}>
      {activeSection === 'dashboard' && (
        <DashboardView
          onNavigate={setActiveSection}
          onLaunchExperiment={handleLaunchExperiment}
          recentExperimentIds={recentExperiments}
          savedSessions={savedSessions}
          moduleProgress={moduleProgress}
        />
      )}

      {activeSection === 'explore' && (
        <ExploreSciencesView
          moduleProgress={moduleProgress}
          onRecordModuleProgress={handleRecordModuleProgress}
          onLaunchExperiment={handleLaunchExperiment}
        />
      )}

      {activeSection === 'laboratory' && (
        <VirtualLabHub
          activeExperiment={activeExperiment}
          onSelectExperiment={handleSelectExperimentInLab}
          onSaveSession={handleSaveSession}
        />
      )}

      {activeSection === 'experiments' && (
        <SavedExperimentsView
          sessions={savedSessions}
          onDeleteSession={handleDeleteSession}
          onLaunchExperiment={handleLaunchExperiment}
        />
      )}

      {activeSection === 'resources' && <LearningResourcesView />}

      {activeSection === 'progress' && (
        <MyProgressView
          moduleProgress={moduleProgress}
          savedSessions={savedSessions}
          onClearAllData={handleClearAllData}
        />
      )}

      {activeSection === 'about' && <AboutBioLabView />}
    </SidebarLayout>
  );
}
