import { useState, type ReactNode } from 'react';
import {
  BarChart3,
  BookOpen,
  Compass,
  FlaskConical,
  Info,
  LayoutDashboard,
  Library,
  Menu,
  X,
} from 'lucide-react';
import { NavSection } from '@/src/types/biolab';

interface SidebarLayoutProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  children: ReactNode;
}

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'explore', label: 'Explore Sciences', icon: Compass },
  { id: 'laboratory', label: 'Virtual Laboratory', icon: FlaskConical },
  { id: 'experiments', label: 'Experiments', icon: BookOpen },
  { id: 'resources', label: 'Learning Resources', icon: Library },
  { id: 'progress', label: 'My Progress', icon: BarChart3 },
  { id: 'about', label: 'About BioLab', icon: Info },
];

export function SidebarLayout({
  activeSection,
  onNavigate,
  children,
}: SidebarLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (id: NavSection) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F5F8FC] text-[#101B2B]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#101B2B] text-white border-r border-slate-800 z-30">
        <div className="px-5 py-6 border-b border-white/10">
          <button
            type="button"
            onClick={() => handleNav('dashboard')}
            className="text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4] rounded"
          >
            <div className="text-lg font-bold tracking-tight text-white whitespace-nowrap">
              BioLab Interactive
            </div>
            <div className="text-xs text-slate-400 mt-0.5">
              From Theory to Experimentation
            </div>
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#2563EB] text-white'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="px-5 py-4 border-t border-white/10 text-[11px] text-slate-400 leading-relaxed">
          Educational Virtual Laboratory
          <br />
          STEM For Tomorrow 2026
        </div>
      </aside>

      {/* Mobile Header Bar (<= 56px height) */}
      <header className="lg:hidden sticky top-0 z-40 h-14 bg-[#101B2B] text-white px-4 flex items-center justify-between border-b border-slate-800">
        <button
          type="button"
          onClick={() => handleNav('dashboard')}
          className="text-base font-bold tracking-tight text-white whitespace-nowrap"
        >
          BioLab Interactive
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen((o) => !o)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="p-2 rounded-lg text-slate-200 hover:bg-white/10"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 top-14 z-30 bg-[#101B2B] text-white p-4 overflow-y-auto">
          <nav className="space-y-1.5" aria-label="Mobile navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`w-full flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-colors ${
                    active ? 'bg-[#2563EB] text-white' : 'text-slate-200 hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 lg:pl-64 min-w-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </div>
      </main>
    </div>
  );
}
