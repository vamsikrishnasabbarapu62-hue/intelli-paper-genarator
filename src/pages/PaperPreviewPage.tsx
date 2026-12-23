import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  Clock3,
  Download,
  FileText,
  Pencil,
  Printer,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Modal } from '../components/Modal';
import { QuestionFormModal, QuestionFormValues } from '../components/QuestionFormModal';
import { DifficultyText, PaperStatusText } from '../components/StatusText';
import {
  DEFAULT_CS_UNITS,
  ExamPaper,
  PageId,
  PaperQuestion,
  PaperStatus,
  Question,
} from '../types/exam';
import {
  analyzePaper,
  formatDateReadable,
  formatPaperAsPlainText,
  getReplacementCandidates,
} from '../utils/paperGenerator';

interface PaperPreviewPageProps {
  paper: ExamPaper | null;
  allPapers: ExamPaper[];
  questionBank: Question[];
  onSelectPaper: (paperId: string) => void;
  onNavigate: (page: PageId) => void;
  onUpdatePaperQuestion: (paperItemId: string, values: QuestionFormValues) => void;
  onDeletePaperQuestion: (paperItemId: string) => void;
  onReplacePaperQuestion: (paperItemId: string, replacement: Question) => void;
  onUpdatePaperStatus: (paperId: string, status: PaperStatus) => void;
  onNotify: (title: string, description?: string, tone?: 'success' | 'info' | 'warning') => void;
}

export function PaperPreviewPage({
  paper,
  allPapers,
  questionBank,
  onSelectPaper,
  onNavigate,
  onUpdatePaperQuestion,
  onDeletePaperQuestion,
  onReplacePaperQuestion,
  onUpdatePaperStatus,
  onNotify,
}: PaperPreviewPageProps) {
  const [editingItem, setEditingItem] = useState<PaperQuestion | null>(null);
  const [replacingItem, setReplacingItem] = useState<PaperQuestion | null>(null);
  const [deletingItem, setDeletingItem] = useState<PaperQuestion | null>(null);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [showMetaInPreview, setShowMetaInPreview] = useState(false);

  const analysis = useMemo(() => (paper ? analyzePaper(paper) : null), [paper]);

  const availableUnits = useMemo(() => {
    const set = new Set<string>(DEFAULT_CS_UNITS);
    questionBank.forEach((q) => set.add(q.unit));
    paper?.unitAllocations.forEach((a) => set.add(a.unit));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [questionBank, paper]);

  const replacementCandidates = useMemo(() => {
    if (!replacingItem || !paper) return [];
    const currentIds = new Set(paper.questions.map((q) => q.questionId));
    return getReplacementCandidates(replacingItem, currentIds, questionBank);
  }, [replacingItem, paper, questionBank]);

  if (!paper || !analysis) {
    return (
      <div className="mx-auto max-w-[760px] rounded-xl border border-slate-200 bg-white px-8 py-16 text-center">
        <FileText className="mx-auto h-10 w-10 text-slate-300" />
        <h2 className="mt-4 text-[18px] font-semibold text-[#0B1E3D]">
          No Examination Paper Selected
        </h2>
        <p className="mt-1.5 text-[14px] text-slate-600">
          Generate a new question paper or open an existing paper from Previous Papers to preview
          and approve it.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('previous-papers')}
            className="h-10 rounded-lg border border-slate-200 bg-white px-4 text-[13.5px] font-medium text-[#0B1E3D] hover:bg-slate-50"
          >
            Browse Previous Papers
          </button>
          <button
            type="button"
            onClick={() => onNavigate('create-paper')}
            className="h-10 rounded-lg bg-[#6356C7] px-5 text-[13.5px] font-medium text-white hover:bg-[#5244B8]"
          >
            Create New Paper
          </button>
        </div>
      </div>
    );
  }

  const handlePrintPdf = () => {
    setExportModalOpen(false);
    // Allow modal overlay to unmount cleanly before triggering print dialog
    setTimeout(() => {
      window.print();
    }, 120);
  };

  const handleDownloadText = () => {
    const content = formatPaperAsPlainText(paper);
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${paper.examName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setExportModalOpen(false);
    onNotify('Downloaded text copy', 'Formatted question paper saved as a .txt file.', 'success');
  };

  // Running sequential question numbering across Sections A, B, and C
  let runningQuestionNumber = 0;

  return (
    <div className="mx-auto max-w-[1100px] space-y-5">
      {/* Toolbar (hidden in print) */}
      <div className="no-print rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center min-w-0">
            <select
              value={paper.id}
              onChange={(e) => onSelectPaper(e.target.value)}
              aria-label="Switch active examination paper"
              className="h-9 max-w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-[13.5px] font-medium text-[#0B1E3D] sm:max-w-[340px]"
            >
              {allPapers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.examName}
                </option>
              ))}
            </select>
            <div className="flex items-center gap-2 text-[13px] shrink-0">
              <PaperStatusText status={paper.status} />
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <span
                className={`font-mono font-semibold tabular-nums ${
                  analysis.isMarksMatched ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {analysis.actualTotalMarks} / {analysis.maxMarks} Marks
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {paper.status !== 'Approved' ? (
              <>
                {paper.status === 'Draft' && (
                  <button
                    type="button"
                    onClick={() => onUpdatePaperStatus(paper.id, 'Pending Review')}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-[13px] font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
                  >
                    <Clock3 className="h-3.5 w-3.5" />
                    <span>Mark Pending Review</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onUpdatePaperStatus(paper.id, 'Approved')}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6356C7] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[#5244B8] whitespace-nowrap"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Teacher Approval</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => onUpdatePaperStatus(paper.id, 'Draft')}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3.5 text-[13px] font-medium text-emerald-800 transition-colors hover:bg-emerald-100 whitespace-nowrap"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Approved · Revert to Draft</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setExportModalOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0B1E3D] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[#132B52] whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              <span>Download PDF</span>
            </button>
          </div>
        </div>

        {/* Subtle teacher view toggle */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[12.5px] text-slate-500">
          <span>
            Created {formatDateReadable(paper.createdAt)} · {paper.questions.length} questions ·{' '}
            {paper.duration}
          </span>
          <label className="inline-flex cursor-pointer items-center gap-2 text-slate-600 select-none">
            <input
              type="checkbox"
              checked={showMetaInPreview}
              onChange={(e) => setShowMetaInPreview(e.target.checked)}
              className="h-3.5 w-3.5 rounded accent-[#6356C7]"
            />
            <span>Show unit &amp; difficulty tags on paper</span>
          </label>
        </div>
      </div>

      {/* Validation Warnings Banner (hidden in print) */}
      {analysis.warnings.length > 0 && (
        <section
          aria-label="Validation warnings"
          className="no-print rounded-xl border border-amber-300 bg-amber-50/80 px-5 py-4 text-[13.5px] text-amber-900"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div className="min-w-0">
              <p className="font-semibold">Examination Validation Warning</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[13px] text-amber-800">
                {analysis.warnings.map((warning, i) => (
                  <li key={i}>{warning}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* Traditional Printable Examination Paper Sheet */}
      <article className="print-only-sheet paper-sheet rounded-xl border border-slate-300 bg-white px-6 py-8 text-[#111827] shadow-sm sm:px-12 sm:py-11">
        {/* Institutional Letterhead */}
        <header className="border-b-2 border-[#0B1E3D] pb-5 text-center">
          <p className="text-[12px] font-semibold tracking-[0.14em] uppercase text-slate-600 font-sans">
            Department of Computer Science &amp; Engineering
          </p>
          <h2 className="mt-1.5 text-[24px] sm:text-[26px] font-bold tracking-tight text-[#0B1E3D]">
            {paper.institutionName}
          </h2>
          <p className="mt-1 text-[17px] font-semibold text-slate-800">{paper.examName}</p>
          <p className="mt-1 text-[14px] text-slate-600">
            {paper.subject} &nbsp;|&nbsp; {paper.classOrSemester}
          </p>
        </header>

        {/* Exam Metadata Strip */}
        <div className="grid grid-cols-1 gap-2 border-b border-slate-300 py-3.5 text-[14px] sm:grid-cols-3">
          <div>
            <span className="font-semibold text-slate-700">Roll No.:</span>{' '}
            <span className="inline-block w-28 border-b border-dotted border-slate-500" />
          </div>
          <div className="sm:text-center">
            <span className="font-semibold text-slate-700">Time Allowed:</span>{' '}
            <span>{paper.duration}</span>
          </div>
          <div className="sm:text-right">
            <span className="font-semibold text-slate-700">Maximum Marks:</span>{' '}
            <span className="font-mono font-semibold tabular-nums">{paper.maxMarks}</span>
          </div>
        </div>

        {/* General Instructions */}
        <div className="border-b border-slate-200 py-4">
          <p className="text-[13.5px] font-bold uppercase tracking-wide text-slate-800 font-sans">
            General Instructions
          </p>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-[14px] leading-relaxed text-slate-700">
            {paper.instructions.map((inst, idx) => (
              <li key={idx}>{inst}</li>
            ))}
          </ol>
        </div>

        {/* Sections A, B, C */}
        <div className="mt-6 space-y-9">
          {analysis.sectionBreakdown.map((sec) => {
            if (sec.questions.length === 0) return null;

            return (
              <section key={sec.section}>
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-800 pb-1.5">
                  <h3 className="text-[15px] font-bold uppercase tracking-wide text-[#0B1E3D] font-sans">
                    Section {sec.section} — {sec.label}
                  </h3>
                  <span className="font-mono text-[13px] font-semibold text-slate-700 tabular-nums">
                    [{sec.subtotal} Marks]
                  </span>
                </div>

                <div className="mt-4 divide-y divide-slate-200/80">
                  {sec.questions.map((q) => {
                    runningQuestionNumber += 1;
                    const qNum = runningQuestionNumber;

                    return (
                      <div
                        key={q.paperItemId}
                        className="print-break-inside-avoid group py-4 first:pt-2 last:pb-0"
                      >
                        <div className="flex items-start justify-between gap-6">
                          <div className="flex items-start gap-3 min-w-0 flex-1">
                            <span className="font-mono text-[14px] font-semibold text-[#0B1E3D] tabular-nums shrink-0 mt-0.5">
                              Q{qNum}.
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="text-[15.5px] leading-relaxed text-[#111827]">
                                {q.text}
                              </p>

                              {/* MCQ choices */}
                              {q.type === 'MCQ' && q.options && q.options.length > 0 && (
                                <div className="mt-2.5 grid gap-x-8 gap-y-1.5 text-[14.5px] text-slate-800 sm:grid-cols-2">
                                  {q.options.map((opt, idx) => (
                                    <div key={idx} className="flex items-baseline gap-2">
                                      <span className="font-mono text-[13px] text-slate-600">
                                        ({String.fromCharCode(65 + idx)})
                                      </span>
                                      <span>{opt}</span>
                                    </div>
                                  ))}
                                </div>
                              )}

                              {/* Optional Teacher Metadata */}
                              {showMetaInPreview && (
                                <p className="mt-2 font-sans text-[12px] text-slate-500">
                                  {q.unit} · {q.topic} · {q.difficulty}
                                </p>
                              )}

                              {/* Teacher Actions (Edit / Replace / Delete) — hidden on print */}
                              <div className="no-print mt-3 flex flex-wrap items-center gap-4 font-sans text-[12.5px]">
                                <button
                                  type="button"
                                  onClick={() => setEditingItem(q)}
                                  className="inline-flex items-center gap-1 font-medium text-slate-500 transition-colors hover:text-[#0B1E3D]"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                  <span>Edit</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setReplacingItem(q)}
                                  className="inline-flex items-center gap-1 font-medium text-[#5244B8] transition-colors hover:text-[#0B1E3D]"
                                >
                                  <ArrowLeftRight className="h-3.5 w-3.5" />
                                  <span>Replace</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeletingItem(q)}
                                  className="inline-flex items-center gap-1 font-medium text-rose-600 transition-colors hover:text-rose-800"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  <span>Delete</span>
                                </button>
                              </div>
                            </div>
                          </div>

                          {/* Right-aligned Marks */}
                          <span className="font-mono text-[13.5px] font-semibold text-[#0B1E3D] tabular-nums shrink-0 mt-0.5 whitespace-nowrap">
                            [{q.marks} {q.marks === 1 ? 'Mark' : 'Marks'}]
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}

          {paper.questions.length === 0 && (
            <p className="py-10 text-center font-sans text-[14px] text-slate-500">
              All questions were removed from this paper. Generate a new paper to repopulate it.
            </p>
          )}
        </div>

        {/* End of Paper Footer */}
        <footer className="mt-10 border-t-2 border-slate-800 pt-4 text-center">
          <p className="font-sans text-[12px] font-semibold uppercase tracking-[0.18em] text-slate-600">
            End of Question Paper
          </p>
          <p className="mt-1.5 font-mono text-[13px] text-slate-700 tabular-nums">
            Total Calculated Marks: {analysis.actualTotalMarks} / {analysis.maxMarks}
          </p>
        </footer>
      </article>

      {/* Edit Question in Paper Modal */}
      <QuestionFormModal
        open={editingItem !== null}
        onClose={() => setEditingItem(null)}
        title="Edit Question on Paper"
        description="Updates apply to this examination paper only and recalculate total marks immediately."
        initialValues={editingItem}
        availableUnits={availableUnits}
        showSubjectField={false}
        submitLabel="Save Changes"
        onSave={(values) => {
          if (editingItem) {
            onUpdatePaperQuestion(editingItem.paperItemId, values);
          }
        }}
      />

      {/* Replace Question Picker Modal */}
      <Modal
        open={replacingItem !== null}
        onClose={() => setReplacingItem(null)}
        title="Replace Question"
        description={
          replacingItem
            ? `Choose an alternative from the Question Bank to replace this ${replacingItem.type} (${replacingItem.marks} marks).`
            : undefined
        }
        maxWidthClass="max-w-3xl"
      >
        {replacementCandidates.length === 0 ? (
          <p className="py-8 text-center text-[14px] text-slate-500">
            All questions from the Question Bank are already included in this paper. Add more
            questions in Question Bank to replace this item.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {replacementCandidates.slice(0, 12).map((candidate) => (
              <div
                key={candidate.id}
                className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] font-medium leading-snug text-[#0B1E3D]">
                    {candidate.text}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-slate-500">
                    <span>{candidate.type}</span>
                    <span aria-hidden="true">·</span>
                    <span>{candidate.unit}</span>
                    <span aria-hidden="true">·</span>
                    <DifficultyText difficulty={candidate.difficulty} />
                    <span aria-hidden="true">·</span>
                    <span className="font-mono font-semibold text-[#0B1E3D] tabular-nums">
                      {candidate.marks} marks
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (replacingItem) {
                      onReplacePaperQuestion(replacingItem.paperItemId, candidate);
                    }
                    setReplacingItem(null);
                  }}
                  className="h-8 shrink-0 rounded-lg border border-slate-200 bg-white px-3.5 text-[12.5px] font-medium text-[#5244B8] transition-colors hover:border-[#6356C7] hover:bg-[#F3F1FC] whitespace-nowrap"
                >
                  Use Question
                </button>
              </div>
            ))}
          </div>
        )}
      </Modal>

      {/* Delete Question from Paper Confirmation */}
      <Modal
        open={deletingItem !== null}
        onClose={() => setDeletingItem(null)}
        title="Remove Question from Paper"
        description="Total marks will be recalculated automatically."
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setDeletingItem(null)}
              className="h-9 rounded-lg border border-slate-200 bg-white px-4 text-[13px] font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (deletingItem) onDeletePaperQuestion(deletingItem.paperItemId);
                setDeletingItem(null);
              }}
              className="h-9 rounded-lg bg-rose-700 px-4 text-[13px] font-medium text-white hover:bg-rose-800"
            >
              Remove Question
            </button>
          </>
        }
      >
        <p className="text-[14px] leading-relaxed text-slate-700">
          Remove this question ({deletingItem?.marks ?? 0} marks) from the examination paper?
        </p>
        {deletingItem && (
          <p className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-[13px] text-[#0B1E3D]">
            {deletingItem.text}
          </p>
        )}
      </Modal>

      {/* Download PDF / Export Interface Modal */}
      <Modal
        open={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        title="Download Examination Paper"
        description="Export a clean A4-formatted question paper ready for printing or PDF saving."
        maxWidthClass="max-w-lg"
        footer={
          <>
            <button
              type="button"
              onClick={handleDownloadText}
              className="h-9 rounded-lg border border-slate-200 bg-white px-4 text-[13px] font-medium text-[#0B1E3D] hover:bg-slate-50"
            >
              Download as .txt
            </button>
            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0B1E3D] px-4 text-[13px] font-medium text-white hover:bg-[#132B52]"
            >
              <Printer className="h-4 w-4" />
              <span>Print / Save as PDF</span>
            </button>
          </>
        }
      >
        <div className="space-y-4 text-[13.5px] text-slate-700">
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 space-y-2">
            <div className="flex justify-between gap-3">
              <span className="text-slate-500">Paper</span>
              <span className="text-right font-medium text-[#0B1E3D]">{paper.examName}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-slate-500">Institution</span>
              <span className="text-right text-[#0B1E3D]">{paper.institutionName}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-slate-500">Questions / Marks</span>
              <span className="font-mono font-semibold text-[#0B1E3D] tabular-nums">
                {paper.questions.length} Qs · {analysis.actualTotalMarks}/{analysis.maxMarks} Marks
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-slate-500">Approval Status</span>
              <PaperStatusText status={paper.status} />
            </div>
          </div>

          {!analysis.isMarksMatched && (
            <div className="flex items-start gap-2 text-[12.5px] text-amber-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>
                Note: Total calculated marks ({analysis.actualTotalMarks}) currently differ from
                maximum marks ({analysis.maxMarks}).
              </span>
            </div>
          )}

          <p className="text-[12.5px] leading-relaxed text-slate-500">
            Clicking <strong>Print / Save as PDF</strong> opens your browser print dialog with
            the navigation bar hidden and clean A4 academic margins applied. Select{' '}
            <em>Save as PDF</em> as the destination to store a PDF file.
          </p>
        </div>
      </Modal>
    </div>
  );
}
