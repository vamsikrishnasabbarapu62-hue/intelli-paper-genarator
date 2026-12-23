import {
  BookOpen,
  Clock3,
  FilePlus2,
  FileText,
  GraduationCap,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import type { ComponentType } from 'react';
import { PageId } from '../types/exam';

interface SidebarProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  questionCount: number;
  paperCount: number;
}

interface NavItem {
  id: PageId;
  label: string;
  icon: ComponentType<{ className?: string }>;
  metaKey?: 'questions' | 'papers';
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'create-paper', label: 'Create Paper', icon: FilePlus2 },
  { id: 'question-bank', label: 'Question Bank', icon: BookOpen, metaKey: 'questions' },
  { id: 'paper-preview', label: 'Paper Preview', icon: FileText },
  { id: 'previous-papers', label: 'Previous Papers', icon: Clock3, metaKey: 'papers' },
];

export function Sidebar({
  activePage,
  onNavigate,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  questionCount,
  paperCount,
}: SidebarProps) {
  const handleSelect = (page: PageId) => {
    onNavigate(page);
    onCloseMobile();
  };

  const renderContent = (isMobile: boolean) => {
    const compact = !isMobile && collapsed;

    return (
      <div className="flex h-full flex-col bg-[#0B1E3D] text-slate-200 select-none">
        {/* Brand mark */}
        <div
          className={`flex h-16 shrink-0 items-center border-b border-white/10 ${
            compact ? 'justify-center px-2' : 'justify-between px-5'
          }`}
        >
          <button
            type="button"
            onClick={() => handleSelect('dashboard')}
            className="flex items-center gap-3 text-left transition-opacity hover:opacity-90"
            title="ExamCraft AI"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6356C7] text-white">
              <GraduationCap className="h-5 w-5" />
            </div>
            {!compact && (
              <span className="text-[15px] font-bold tracking-tight text-white whitespace-nowrap">
                ExamCraft AI
              </span>
            )}
          </button>

          {isMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="flex h-9 w-9 items-center justify-center rounded-md text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Navigation links */}
        <nav className="flex-1 space-y-1 px-3 py-5" aria-label="Primary">
          {!compact && (
            <p className="px-3 pb-2 text-[11px] font-medium tracking-wide text-slate-400">
              Workspace
            </p>
          )}

          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            const count =
              item.metaKey === 'questions'
                ? questionCount
                : item.metaKey === 'papers'
                  ? paperCount
                  : undefined;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                title={compact ? item.label : undefined}
                aria-current={isActive ? 'page' : undefined}
                className={`group flex w-full items-center rounded-lg transition-colors duration-150 ${
                  compact ? 'h-11 justify-center px-0' : 'h-10 justify-between px-3'
                } ${
                  isActive
                    ? 'bg-[#6356C7] text-white font-semibold'
                    : 'text-slate-300 hover:bg-white/[0.07] hover:text-white font-medium'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`h-[18px] w-[18px] shrink-0 ${
                      isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'
                    }`}
                  />
                  {!compact && <span className="text-[13.5px] truncate">{item.label}</span>}
                </span>

                {!compact && count !== undefined && (
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      isActive ? 'text-white/85' : 'text-slate-400'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom collapse control & prototype note */}
        <div className="shrink-0 border-t border-white/10 p-3">
          {!isMobile && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className={`flex h-9 w-full items-center rounded-lg text-slate-300 transition-colors hover:bg-white/[0.07] hover:text-white ${
                compact ? 'justify-center px-0' : 'gap-2.5 px-3'
              }`}
              title={compact ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {compact ? (
                <PanelLeftOpen className="h-[18px] w-[18px]" />
              ) : (
                <>
                  <PanelLeftClose className="h-[18px] w-[18px] shrink-0 text-slate-400" />
                  <span className="text-[13px] whitespace-nowrap">Collapse Sidebar</span>
                </>
              )}
            </button>
          )}

          {!compact && (
            <div className="mt-2 px-3 pt-2 border-t border-white/[0.07] text-[11.5px] leading-relaxed text-slate-400">
              <p className="font-medium text-slate-300">Frontend Prototype</p>
              <p>Sample data · Local session</p>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={`no-print hidden lg:flex lg:flex-col lg:shrink-0 transition-[width] duration-200 ease-out sticky top-0 h-screen ${
          collapsed ? 'w-[72px]' : 'w-[248px]'
        }`}
      >
        {renderContent(false)}
      </aside>

      {/* Mobile drawer overlay */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#08152B]/60 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-[264px] max-w-[82vw] flex-col h-full shadow-xl">
            {renderContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
