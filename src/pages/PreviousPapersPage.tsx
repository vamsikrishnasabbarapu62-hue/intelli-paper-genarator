import { Eye, Plus, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Modal } from '../components/Modal';
import { PaperStatusText } from '../components/StatusText';
import { ExamPaper, PageId, PAPER_STATUSES, PaperStatus } from '../types/exam';
import { formatDateReadable } from '../utils/paperGenerator';

interface PreviousPapersPageProps {
  papers: ExamPaper[];
  onViewPaper: (paperId: string) => void;
  onDeletePaper: (paperId: string) => void;
  onNavigate: (page: PageId) => void;
}

export function PreviousPapersPage({
  papers,
  onViewPaper,
  onDeletePaper,
  onNavigate,
}: PreviousPapersPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<PaperStatus | 'All'>('All');
  const [deletingPaper, setDeletingPaper] = useState<ExamPaper | null>(null);

  const filteredPapers = useMemo(() => {
    const term = searchQuery.trim().toLowerCase();
    return [...papers]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .filter((paper) => {
        if (statusFilter !== 'All' && paper.status !== statusFilter) return false;
        if (!term) return true;
        return (
          paper.examName.toLowerCase().includes(term) ||
          paper.subject.toLowerCase().includes(term) ||
          paper.institutionName.toLowerCase().includes(term) ||
          paper.classOrSemester.toLowerCase().includes(term)
        );
      });
  }, [papers, searchQuery, statusFilter]);

  const counts = useMemo(
    () => ({
      All: papers.length,
      Draft: papers.filter((p) => p.status === 'Draft').length,
      'Pending Review': papers.filter((p) => p.status === 'Pending Review').length,
      Approved: papers.filter((p) => p.status === 'Approved').length,
    }),
    [papers]
  );

  return (
    <div className="mx-auto max-w-[1280px] space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-[22px] font-bold tracking-tight text-[#0B1E3D]">
            Previous Papers
          </h2>
          <p className="mt-1 text-[14px] text-slate-600 tabular-nums">
            {papers.length} examination {papers.length === 1 ? 'paper' : 'papers'} stored in
            your local session
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('create-paper')}
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#6356C7] px-4 text-[13.5px] font-medium text-white transition-colors hover:bg-[#5244B8] whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Create New Paper</span>
        </button>
      </div>

      {/* Filter Tabs + Search */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div
          className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
          role="tablist"
          aria-label="Filter papers by status"
        >
          {(['All', ...PAPER_STATUSES] as const).map((status) => {
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusFilter(status)}
                className={`rounded-md px-3 py-1.5 text-[12.5px] font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white text-[#0B1E3D] shadow-sm'
                    : 'text-slate-600 hover:text-[#0B1E3D]'
                }`}
              >
                {status}{' '}
                <span className="ml-1 font-mono text-[11px] text-slate-400 tabular-nums">
                  {counts[status]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-[300px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search paper or subject..."
            aria-label="Search previous papers"
            className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-[13.5px] text-[#111C30] placeholder:text-slate-400 hover:border-slate-300"
          />
        </div>
      </div>

      {/* Papers Table */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {filteredPapers.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-[15px] font-medium text-[#0B1E3D]">
              No examination papers match your current view
            </p>
            <p className="mt-1 text-[13px] text-slate-500">
              Try changing the status filter or generate a new question paper.
            </p>
          </div>
        ) : (
          <div className="clean-scroll overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[12px] font-medium text-slate-500">
                  <th className="py-3 pl-6 pr-4 font-medium">Paper Name</th>
                  <th className="px-4 py-3 font-medium">Subject</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 text-right font-medium">Max Marks</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="py-3 pl-4 pr-6 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13.5px]">
                {filteredPapers.map((paper) => {
                  const computedMarks = paper.questions.reduce((s, q) => s + q.marks, 0);
                  const hasMismatch = computedMarks !== paper.maxMarks;

                  return (
                    <tr key={paper.id} className="transition-colors hover:bg-slate-50/80">
                      <td className="py-4 pl-6 pr-4">
                        <button
                          type="button"
                          onClick={() => onViewPaper(paper.id)}
                          className="text-left font-medium text-[#0B1E3D] transition-colors hover:text-[#5244B8]"
                        >
                          {paper.examName}
                        </button>
                        <div className="mt-0.5 text-[12px] text-slate-500">
                          {paper.institutionName} · {paper.classOrSemester} ·{' '}
                          {paper.questions.length} Qs
                        </div>
                      </td>
                      <td className="px-4 py-4 text-slate-600 whitespace-nowrap">
                        {paper.subject}
                      </td>
                      <td className="px-4 py-4 font-mono text-[12.5px] text-slate-600 tabular-nums whitespace-nowrap">
                        {formatDateReadable(paper.createdAt)}
                      </td>
                      <td className="px-4 py-4 text-right font-mono tabular-nums whitespace-nowrap">
                        <span className="text-[13px] font-semibold text-[#0B1E3D]">
                          {paper.maxMarks}
                        </span>
                        {hasMismatch && (
                          <span className="block text-[11px] font-sans text-amber-700">
                            {computedMarks} assigned
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <PaperStatusText status={paper.status} />
                      </td>
                      <td className="py-4 pl-4 pr-6 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onViewPaper(paper.id)}
                            className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 text-[12.5px] font-medium text-[#0B1E3D] transition-colors hover:bg-slate-50 hover:text-[#5244B8]"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>View</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingPaper(paper)}
                            aria-label="Delete paper"
                            title="Delete paper"
                            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Delete Paper Confirmation */}
      <Modal
        open={deletingPaper !== null}
        onClose={() => setDeletingPaper(null)}
        title="Delete Examination Paper"
        description="This removes the paper from your local session list."
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setDeletingPaper(null)}
              className="h-9 rounded-lg border border-slate-200 bg-white px-4 text-[13px] font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (deletingPaper) onDeletePaper(deletingPaper.id);
                setDeletingPaper(null);
              }}
              className="h-9 rounded-lg bg-rose-700 px-4 text-[13px] font-medium text-white hover:bg-rose-800"
            >
              Delete Paper
            </button>
          </>
        }
      >
        <p className="text-[14px] leading-relaxed text-slate-700">
          Are you sure you want to delete{' '}
          <strong className="font-semibold text-[#0B1E3D]">{deletingPaper?.examName}</strong>?
        </p>
      </Modal>
    </div>
  );
}
