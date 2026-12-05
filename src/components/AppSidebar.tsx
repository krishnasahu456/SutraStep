import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Code2,
  Cpu,
  GitBranch,
  GraduationCap,
  HelpCircle,
  Lock,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { UI_COPY } from '../data/conceptCard';
import type { Language, RunState } from '../types/tutor';
import type { WorkspaceTab } from './ProblemBanner';

interface AppSidebarProps {
  language: Language;
  activeTab: WorkspaceTab;
  runState: RunState;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onTabChange: (tab: WorkspaceTab) => void;
}

export function AppSidebar({
  language,
  activeTab,
  runState,
  mobileOpen,
  onCloseMobile,
  onTabChange,
}: AppSidebarProps) {
  const copy = UI_COPY[language];
  const isHi = language === 'hi';
  const [flowOpen, setFlowOpen] = useState(false);
  const [studentIdx, setStudentIdx] = useState<0 | 1>(0);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseMobile();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const students = [
    { name: 'Aarav Kulkarni', initials: 'AK', track: isHi ? 'प्रथम वर्ष सी.एस.ई.' : '1st-Yr CSE' },
    { name: 'Gaurav Kumar', initials: 'GK', track: isHi ? 'प्लेसमेंट तैयारी' : 'Placement Prep' },
  ] as const;
  const student = students[studentIdx];

  const deducedCount = [
    runState.verifiedSteps.hasInitBounds,
    runState.verifiedSteps.hasIter1Mid4 && runState.verifiedSteps.hasLowUpdate5,
    runState.verifiedSteps.hasIter2Mid6 && runState.verifiedSteps.hasHighUpdate5,
    runState.verifiedSteps.hasIter3Mid5,
    runState.verifiedSteps.hasInspectedCount3,
  ].filter(Boolean).length;

  const handleSelectTab = (tab: WorkspaceTab) => {
    onTabChange(tab);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-[var(--bg-surface)] text-[var(--text-primary)]">
      <div className="space-y-6 overflow-y-auto px-3.5 py-4">
        {/* Brand Header */}
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#6366F1] to-[#7C3AED] text-white shadow-xs"
              aria-hidden="true"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <rect x="2" y="6" width="5" height="12" rx="1.5" fill="currentColor" fillOpacity="0.45" />
                <rect x="9.5" y="4" width="5" height="16" rx="1.5" fill="currentColor" />
                <rect x="17" y="6" width="5" height="12" rx="1.5" fill="currentColor" fillOpacity="0.45" />
              </svg>
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-extrabold tracking-tight text-[var(--text-primary)]">
                SocraticLab
              </div>
              <div className="truncate text-[11px] font-medium text-[var(--accent)]">
                {copy.brandTitle} · {isHi ? 'बाइनरी खोज' : 'Binary Search'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label={isHi ? 'मेनू बंद करें' : 'Close sidebar'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)] lg:hidden"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Group 1: BINARY SEARCH CHALLENGE */}
        <div className="space-y-1.5">
          <div className="px-2 text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            {isHi ? 'बाइनरी खोज चुनौती' : 'BINARY SEARCH CHALLENGE'}
          </div>
          <nav
            role="tablist"
            aria-label="Workspace views"
            className="flex flex-col gap-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'tutor'}
              aria-label={copy.tabTutor}
              onClick={() => handleSelectTab('tutor')}
              className={`flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition-all whitespace-nowrap ${
                activeTab === 'tutor'
                  ? 'bg-[#6366F1] text-white shadow-xs'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <GraduationCap className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{copy.tabTutor}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'simulator'}
              aria-label={copy.tabSimulator}
              onClick={() => handleSelectTab('simulator')}
              className={`flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition-all whitespace-nowrap ${
                activeTab === 'simulator'
                  ? 'bg-[#6366F1] text-white shadow-xs'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <GitBranch className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{copy.tabSimulator}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'architecture'}
              aria-label={copy.tabArchitecture}
              onClick={() => handleSelectTab('architecture')}
              className={`flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition-all whitespace-nowrap ${
                activeTab === 'architecture'
                  ? 'bg-[#6366F1] text-white shadow-xs'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Cpu className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{copy.tabArchitecture}</span>
            </button>
          </nav>

          {/* Flow Guide Collapsible Accordion */}
          <div className="pt-1">
            <button
              type="button"
              aria-expanded={flowOpen}
              onClick={() => setFlowOpen((v) => !v)}
              className="flex min-h-[38px] w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)]"
            >
              <span className="inline-flex items-center gap-2.5">
                <BookOpen className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
                <span>{isHi ? 'प्रवाह मार्गदर्शिका' : 'Flow Guide'}</span>
              </span>
              {flowOpen ? (
                <ChevronUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
            </button>

            {flowOpen && (
              <div className="mt-1.5 space-y-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-2.5 text-[11px] text-[var(--text-secondary)]">
                <div className="flex items-start gap-1.5">
                  <span className="font-mono font-bold text-[var(--accent)]">1.</span>
                  <span>
                    {isHi
                      ? 'प्रयास 1: सीमा (0..8) एवं प्रथम mid निकालें।'
                      : 'Turn 1: State bounds (0..8) and initial mid.'}
                  </span>
                </div>
                <div className="flex items-start gap-1.5">
                  <span className="font-mono font-bold text-[var(--ptr-low-text)]">2.</span>
                  <span>
                    {isHi
                      ? 'प्रयास 2: आधा भाग हटाकर low/high अद्यतन करें।'
                      : 'Turn 2: Justify half-cut & update low/high.'}
                  </span>
                </div>
                <div className="flex items-start gap-1.5">
                  <span className="font-mono font-bold text-[var(--status-correct)]">3.</span>
                  <span>
                    {isHi
                      ? 'प्रयास 3: सूचकांक 5 एवं 3 जाँच की पुष्टि करें।'
                      : 'Turn 3: Confirm index 5 and 3 inspections.'}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Group 2: AI LEARNING PLATFORM */}
        <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-4">
          <div className="px-2 text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            {isHi ? 'ए.आई. शिक्षण मंच' : 'AI LEARNING PLATFORM'}
          </div>
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => handleSelectTab('tutor')}
              className="flex w-full items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)]/60 px-2.5 py-2 text-left text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent)]"
            >
              <span className="inline-flex items-center gap-2 truncate">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#6366F1]" aria-hidden="true" />
                <span className="truncate">
                  {isHi ? 'सोक्रेटिक साथी' : 'Socratic Companion'}
                </span>
              </span>
              <span className="font-mono text-[10px] font-semibold text-[var(--accent)]">
                {runState.turns}/3
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectTab('architecture')}
              className="flex w-full items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)]/60 px-2.5 py-2 text-left text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent)]"
            >
              <span className="inline-flex items-center gap-2 truncate">
                <HelpCircle className="h-3.5 w-3.5 shrink-0 text-[#D946EF]" aria-hidden="true" />
                <span className="truncate">
                  {isHi ? 'तर्क-आधारित प्रश्न विधि' : 'Why-Prompt Mode'}
                </span>
              </span>
              <span className="font-mono text-[10px] font-semibold text-[var(--ptr-mid-text)]">
                ON
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectTab('simulator')}
              className="flex w-full items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)]/60 px-2.5 py-2 text-left text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent)]"
            >
              <span className="inline-flex items-center gap-2 truncate">
                <Code2 className="h-3.5 w-3.5 shrink-0 text-[#06B6D4]" aria-hidden="true" />
                <span className="truncate">
                  {isHi ? 'कोड प्रयोगशाला दृश्य' : 'Code Lab View'}
                </span>
              </span>
              <span className="font-mono text-[10px] font-semibold text-[var(--ptr-high-text)]">
                JS/PY
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Group 3: STUDENT PROFILE */}
      <div className="border-t border-[var(--border-subtle)] p-3.5">
        <div className="mb-2 px-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
          {isHi ? 'छात्र प्रोफ़ाइल' : 'STUDENT PROFILE'}
        </div>
        <button
          type="button"
          onClick={() => setStudentIdx((prev) => (prev === 0 ? 1 : 0))}
          title={isHi ? 'छात्र प्रोफ़ाइल बदलें' : 'Click to switch learner profile'}
          className="flex w-full items-center gap-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-2.5 text-left hover:border-[var(--accent)]"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#6366F1] to-[#D946EF] font-mono text-xs font-bold text-white">
            {student.initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-bold text-[var(--text-primary)]">
              {student.name}
            </div>
            <div className="truncate font-mono text-[11px] tabular-nums text-[var(--text-secondary)]">
              {isHi ? `सत्यापित चरण: ${deducedCount}/5` : `Checkpoints: ${deducedCount}/5`}
            </div>
          </div>
        </button>

        <div className="mt-2 flex items-center gap-1.5 px-1 text-[11px] font-medium text-[var(--status-correct-text)]">
          <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
          <ShieldCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span className="truncate">
            {isHi ? 'शून्य-लॉगिन गोपनीय मोड' : 'Zero-Login Incognito'}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Permanent Left Sidebar */}
      <aside
        aria-label="SocraticLab Navigation"
        className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-[var(--border-subtle)] lg:bg-[var(--bg-surface)] lg:sticky lg:top-0 lg:h-screen"
      >
        {navContent}
      </aside>

      {/* Mobile Collapsible Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
        >
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full w-64 max-w-[82vw] flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
