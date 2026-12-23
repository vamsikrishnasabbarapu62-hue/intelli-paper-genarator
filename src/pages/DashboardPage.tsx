import { ArrowRight, Plus } from 'lucide-react';
import { DifficultyChart } from '../components/DifficultyChart';
import { PaperStatusText } from '../components/StatusText';
import { Difficulty, ExamPaper, PageId, Question } from '../types/exam';
import { formatDateReadable } from '../utils/paperGenerator';

interface DashboardPageProps {
  questions: Question[];
  papers: ExamPaper[];
  onNavigate: (page: PageId) => void;
  onViewPaper: (paperId: string) => void;
  onFilterBankByDifficulty: (difficulty: Difficulty) => void;
  onFilterBankByUnit: (unit: string) => void;
}

export function DashboardPage({
  questions,
  papers,
  onNavigate,
  onViewPaper,
  onFilterBankByDifficulty,
  onFilterBankByUnit,
}: DashboardPageProps) {
  const totalPapers = papers.length;
  const totalQuestions = questions.length;
  const draftCount = papers.filter((p) => p.status === 'Draft').length;
  const pendingCount = papers.filter((p) => p.status === 'Pending Review').length;
  const approvedCount = papers.filter((p) => p.status === 'Approved').length;

  const recentPapers = [...papers]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);

  const mcqCount = questions.filter((q) => q.type === 'MCQ').length;
  const shortCount = questions.filter((q) => q.type === 'Short Answer').length;
  const longCount = questions.filter((q) => q.type === 'Long Answer').length;

  // Group question counts by unit
  const unitMap = new Map<string, number>();
  questions.forEach((q) => {
    unitMap.set(q.unit, (unitMap.get(q.unit) ?? 0) + 1);
  });
  const unitStats = Array.from(unitMap.entries()).sort((a, b) =>
    a[0].localeCompare(b[0])
  );
  const maxUnitCount = Math.max(1, ...unitStats.map(([, count]) => count));

  const metrics = [
    {
      label: 'Total Papers Generated',
      value: totalPapers,
      note: pendingCount > 0 ? `${pendingCount} pending review` : 'Across all subjects',
      onClick: () => onNavigate('previous-papers'),
    },
    {
      label: 'Questions in Question Bank',
      value: totalQuestions,
      note: `${unitStats.length} syllabus units covered`,
      onClick: () => onNavigate('question-bank'),
    },
    {
      label: 'Draft Papers',
      value: draftCount,
      note: 'Awaiting completion or review',
      onClick: () => onNavigate('previous-papers'),
    },
    {
      label: 'Approved Papers',
      value: approvedCount,
      note: 'Cleared for printing',
      onClick: () => onNavigate('previous-papers'),
    },
  ];

  return (
    <div className="mx-auto max-w-[1280px] space-y-6">
      {/* Welcome header band */}
      <section className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white px-6 py-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-[24px] sm:text-[26px] font-bold tracking-tight text-[#0B1E3D]">
            Welcome to ExamCraft AI
          </h2>
          <p className="mt-1.5 max-w-2xl text-[14.5px] leading-relaxed text-slate-600">
            Assemble balanced examination papers from your Computer Science question bank,
            verify unit-wise marks allocation, and prepare print-ready academic layouts.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('question-bank')}
            className="h-10 rounded-lg border border-slate-200 bg-white px-4 text-[13.5px] font-medium text-[#0B1E3D] transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            Open Question Bank
          </button>
          <button
            type="button"
            onClick={() => onNavigate('create-paper')}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#6356C7] px-5 text-[13.5px] font-medium text-white transition-colors hover:bg-[#5244B8] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Create New Paper</span>
          </button>
        </div>
      </section>

      {/* KPI Metrics Row */}
      <section
        aria-label="Key metrics"
        className="grid grid-cols-1 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x"
      >
        {metrics.map((metric, idx) => (
          <button
            key={metric.label}
            type="button"
            onClick={metric.onClick}
            className={`group flex flex-col justify-between p-5 text-left transition-colors hover:bg-slate-50/80 ${
              idx === 2 ? 'sm:border-t sm:border-slate-200 lg:border-t-0' : ''
            } ${
              idx === 3 ? 'sm:border-t sm:border-slate-200 lg:border-t-0' : ''
            } ${idx === 1 || idx === 3 ? 'sm:border-l sm:border-slate-200 lg:border-l-0' : ''}`}
          >
            <span className="text-[13px] font-medium text-slate-600 group-hover:text-[#0B1E3D] transition-colors">
              {metric.label}
            </span>
            <span className="mt-3 font-mono text-[32px] font-semibold leading-none tracking-tight text-[#0B1E3D] tabular-nums">
              {metric.value}
            </span>
            <span className="mt-2.5 text-[12px] text-slate-500">{metric.note}</span>
          </button>
        ))}
      </section>

      {/* Difficulty chart + Syllabus unit breakdown */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-5 border-b border-slate-100">
            <div>
              <h3 className="text-[16px] font-semibold text-[#0B1E3D]">
                Question Distribution by Difficulty
              </h3>
              <p className="mt-0.5 text-[13px] text-slate-500">
                Select any difficulty level to inspect matching questions
              </p>
            </div>
            <div className="flex items-center gap-2 text-[12px] text-slate-500 tabular-nums">
              <span>MCQ {mcqCount}</span>
              <span aria-hidden="true">·</span>
              <span>Short {shortCount}</span>
              <span aria-hidden="true">·</span>
              <span>Long {longCount}</span>
            </div>
          </div>

          <div className="flex-1 flex flex-col justify-center pt-6">
            <DifficultyChart
              questions={questions}
              onFilterByDifficulty={onFilterBankByDifficulty}
            />
          </div>
        </div>

        <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <div className="flex items-baseline justify-between gap-2 pb-4 border-b border-slate-100">
            <h3 className="text-[16px] font-semibold text-[#0B1E3D]">
              Syllabus Unit Balance
            </h3>
            <span className="font-mono text-[12px] text-slate-500 tabular-nums">
              {unitStats.length} units
            </span>
          </div>

          <div className="mt-3 flex-1 space-y-2.5">
            {unitStats.length === 0 ? (
              <p className="py-8 text-center text-[13px] text-slate-500">
                No questions in the bank yet.
              </p>
            ) : (
              unitStats.map(([unit, count]) => {
                const widthPct = Math.round((count / maxUnitCount) * 100);
                return (
                  <button
                    key={unit}
                    type="button"
                    onClick={() => onFilterBankByUnit(unit)}
                    className="group block w-full rounded-md py-1.5 text-left transition-colors hover:bg-slate-50 px-2 -mx-2"
                  >
                    <div className="flex items-baseline justify-between gap-3 text-[13px]">
                      <span className="truncate font-medium text-slate-700 group-hover:text-[#5244B8] transition-colors">
                        {unit}
                      </span>
                      <span className="font-mono text-[12px] font-semibold text-[#0B1E3D] tabular-nums shrink-0">
                        {count}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#ECEFF6]">
                      <div
                        className="h-full rounded-full bg-[#1E3C6B] transition-all duration-300 group-hover:bg-[#6356C7]"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* Recent Examination Papers */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div>
            <h3 className="text-[16px] font-semibold text-[#0B1E3D]">
              Recent Examination Papers
            </h3>
            <p className="mt-0.5 text-[13px] text-slate-500">
              Latest drafts, reviews, and approved assessments
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('previous-papers')}
            className="inline-flex items-center gap-1 text-[13px] font-medium text-[#5244B8] transition-colors hover:text-[#0B1E3D] whitespace-nowrap shrink-0"
          >
            <span>View all</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {recentPapers.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-[14px] font-medium text-slate-700">
              No examination papers created yet.
            </p>
            <p className="mt-1 text-[13px] text-slate-500">
              Start by configuring exam details and generating your first draft paper.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('create-paper')}
              className="mt-4 h-9 rounded-lg bg-[#0B1E3D] px-4 text-[13px] font-medium text-white hover:bg-[#132B52]"
            >
              Create New Paper
            </button>
          </div>
        ) : (
          <div className="clean-scroll overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[12px] font-medium text-slate-500">
                  <th className="py-3 pl-6 pr-4 font-medium">Examination Name</th>
                  <th className="px-4 py-3 font-medium">Subject</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 text-right font-medium">Max Marks</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="py-3 pl-4 pr-6 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13.5px]">
                {recentPapers.map((paper) => (
                  <tr
                    key={paper.id}
                    className="transition-colors hover:bg-slate-50/80"
                  >
                    <td className="py-3.5 pl-6 pr-4">
                      <button
                        type="button"
                        onClick={() => onViewPaper(paper.id)}
                        className="font-medium text-[#0B1E3D] text-left transition-colors hover:text-[#5244B8]"
                      >
                        {paper.examName}
                      </button>
                      <div className="mt-0.5 text-[12px] text-slate-500">
                        {paper.institutionName} · {paper.questions.length} questions
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap">
                      {paper.subject}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[12.5px] text-slate-600 tabular-nums whitespace-nowrap">
                      {formatDateReadable(paper.createdAt)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-[13px] font-medium text-[#0B1E3D] tabular-nums whitespace-nowrap">
                      {paper.maxMarks}
                    </td>
                    <td className="px-4 py-3.5">
                      <PaperStatusText status={paper.status} />
                    </td>
                    <td className="py-3.5 pl-4 pr-6 text-right">
                      <button
                        type="button"
                        onClick={() => onViewPaper(paper.id)}
                        className="text-[13px] font-medium text-[#5244B8] transition-colors hover:text-[#0B1E3D] whitespace-nowrap"
                      >
                        Open Preview
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
