import { Menu, Plus } from 'lucide-react';
import { PageId } from '../types/exam';

interface TopBarProps {
  activePage: PageId;
  onOpenMobileMenu: () => void;
  onCreatePaper: () => void;
}

const PAGE_TITLES: Record<PageId, string> = {
  dashboard: 'Dashboard',
  'create-paper': 'Create Question Paper',
  'question-bank': 'Question Bank',
  'paper-preview': 'Question Paper Preview',
  'previous-papers': 'Previous Papers',
};

export function TopBar({ activePage, onOpenMobileMenu, onCreatePaper }: TopBarProps) {
  return (
    <header className="no-print sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-6 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-[#0B1E3D] lg:hidden shrink-0"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 min-w-0 text-sm">
          <span className="hidden sm:inline text-slate-400 font-medium whitespace-nowrap">
            ExamCraft AI
          </span>
          <span className="hidden sm:inline text-slate-300" aria-hidden="true">
            /
          </span>
          <h1 className="text-[15px] font-semibold text-[#0B1E3D] truncate">
            {PAGE_TITLES[activePage]}
          </h1>
        </div>
      </div>

      {activePage !== 'create-paper' && (
        <button
          type="button"
          onClick={onCreatePaper}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0B1E3D] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[#132B52] whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Create New Paper</span>
        </button>
      )}
    </header>
  );
}
