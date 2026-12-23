import { Pencil, Plus, RotateCcw, Search, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Modal } from '../components/Modal';
import { QuestionFormModal, QuestionFormValues } from '../components/QuestionFormModal';
import { DifficultyText } from '../components/StatusText';
import {
  DEFAULT_CS_UNITS,
  DIFFICULTIES,
  Difficulty,
  QUESTION_TYPES,
  Question,
  QuestionType,
} from '../types/exam';

interface QuestionBankPageProps {
  questions: Question[];
  initialDifficultyFilter?: Difficulty | 'All';
  initialUnitFilter?: string;
  onClearInitialFilters?: () => void;
  onAddQuestion: (values: QuestionFormValues) => void;
  onUpdateQuestion: (id: string, values: QuestionFormValues) => void;
  onDeleteQuestion: (id: string) => void;
}

export function QuestionBankPage({
  questions,
  initialDifficultyFilter = 'All',
  initialUnitFilter = 'All',
  onClearInitialFilters,
  onAddQuestion,
  onUpdateQuestion,
  onDeleteQuestion,
}: QuestionBankPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [unitFilter, setUnitFilter] = useState<string>(initialUnitFilter);
  const [difficultyFilter, setDifficultyFilter] = useState<Difficulty | 'All'>(
    initialDifficultyFilter
  );
  const [typeFilter, setTypeFilter] = useState<QuestionType | 'All'>('All');

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [deletingQuestion, setDeletingQuestion] = useState<Question | null>(null);

  useEffect(() => {
    setDifficultyFilter(initialDifficultyFilter);
  }, [initialDifficultyFilter]);

  useEffect(() => {
    setUnitFilter(initialUnitFilter);
  }, [initialUnitFilter]);

  const availableUnits = useMemo(() => {
    const set = new Set<string>(DEFAULT_CS_UNITS);
    questions.forEach((q) => set.add(q.unit));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [questions]);

  const filteredQuestions = useMemo(() => {
    const term = searchQuery.trim().toLowerCase();
    return questions.filter((q) => {
      if (unitFilter !== 'All' && q.unit !== unitFilter) return false;
      if (difficultyFilter !== 'All' && q.difficulty !== difficultyFilter) return false;
      if (typeFilter !== 'All' && q.type !== typeFilter) return false;
      if (!term) return true;
      return (
        q.text.toLowerCase().includes(term) ||
        q.topic.toLowerCase().includes(term) ||
        q.subject.toLowerCase().includes(term) ||
        q.unit.toLowerCase().includes(term)
      );
    });
  }, [questions, searchQuery, unitFilter, difficultyFilter, typeFilter]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    unitFilter !== 'All' ||
    difficultyFilter !== 'All' ||
    typeFilter !== 'All';

  const resetFilters = () => {
    setSearchQuery('');
    setUnitFilter('All');
    setDifficultyFilter('All');
    setTypeFilter('All');
    onClearInitialFilters?.();
  };

  const openAddModal = () => {
    setEditingQuestion(null);
    setFormModalOpen(true);
  };

  const openEditModal = (q: Question) => {
    setEditingQuestion(q);
    setFormModalOpen(true);
  };

  const handleSave = (values: QuestionFormValues) => {
    if (editingQuestion) {
      onUpdateQuestion(editingQuestion.id, values);
    } else {
      onAddQuestion(values);
    }
  };

  return (
    <div className="mx-auto max-w-[1280px] space-y-5">
      {/* Header row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-[22px] font-bold tracking-tight text-[#0B1E3D]">
            Question Bank
          </h2>
          <p className="mt-1 text-[14px] text-slate-600 tabular-nums">
            Showing {filteredQuestions.length} of {questions.length} Computer Science questions
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#6356C7] px-4 text-[13.5px] font-medium text-white transition-colors hover:bg-[#5244B8] whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Add Question</span>
        </button>
      </div>

      {/* Search & Filters */}
      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search question text, topic, subject, or unit..."
              aria-label="Search questions"
              className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-[13.5px] text-[#111C30] placeholder:text-slate-400 hover:border-slate-300"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={unitFilter}
              onChange={(e) => setUnitFilter(e.target.value)}
              aria-label="Filter by syllabus unit"
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-[13.5px] text-[#111C30] hover:border-slate-300"
            >
              <option value="All">All Units</option>
              {availableUnits.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value as Difficulty | 'All')}
              aria-label="Filter by difficulty"
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-[13.5px] text-[#111C30] hover:border-slate-300"
            >
              <option value="All">All Difficulties</option>
              {DIFFICULTIES.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as QuestionType | 'All')}
              aria-label="Filter by question type"
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-[13.5px] text-[#111C30] hover:border-slate-300"
            >
              <option value="All">All Types</option>
              {QUESTION_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        {hasActiveFilters && (
          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-[12.5px] text-slate-500">
            <span>
              Filters active
              {unitFilter !== 'All' ? ` · ${unitFilter}` : ''}
              {difficultyFilter !== 'All' ? ` · ${difficultyFilter}` : ''}
              {typeFilter !== 'All' ? ` · ${typeFilter}` : ''}
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 font-medium text-[#5244B8] hover:text-[#0B1E3D]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset filters</span>
            </button>
          </div>
        )}
      </section>

      {/* Questions Table */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {filteredQuestions.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-[15px] font-medium text-[#0B1E3D]">
              No matching questions found
            </p>
            <p className="mt-1 text-[13px] text-slate-500">
              Try adjusting your search keywords or filters, or add a new question to the bank.
            </p>
            <div className="mt-4 flex items-center justify-center gap-3">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="h-9 rounded-lg border border-slate-200 bg-white px-4 text-[13px] font-medium text-slate-700 hover:bg-slate-50"
                >
                  Clear Filters
                </button>
              )}
              <button
                type="button"
                onClick={openAddModal}
                className="h-9 rounded-lg bg-[#0B1E3D] px-4 text-[13px] font-medium text-white hover:bg-[#132B52]"
              >
                Add Question
              </button>
            </div>
          </div>
        ) : (
          <div className="clean-scroll overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[12px] font-medium text-slate-500">
                  <th className="w-[46%] py-3 pl-6 pr-4 font-medium">Question</th>
                  <th className="px-4 py-3 font-medium">Topic</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Difficulty</th>
                  <th className="px-4 py-3 text-right font-medium">Marks</th>
                  <th className="py-3 pl-4 pr-6 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13.5px]">
                {filteredQuestions.map((q) => (
                  <tr key={q.id} className="align-top transition-colors hover:bg-slate-50/80">
                    <td className="py-4 pl-6 pr-4">
                      <p className="font-medium leading-snug text-[#0B1E3D]">{q.text}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-slate-500">
                        <span>{q.subject}</span>
                        <span aria-hidden="true">·</span>
                        <span>{q.unit}</span>
                      </div>
                      {q.type === 'MCQ' && q.options && q.options.length > 0 && (
                        <div className="mt-2 grid gap-x-4 gap-y-1 text-[12px] text-slate-600 sm:grid-cols-2">
                          {q.options.map((opt, idx) => (
                            <span key={idx} className="truncate">
                              <span className="font-mono text-slate-400">
                                ({String.fromCharCode(65 + idx)})
                              </span>{' '}
                              {opt}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-4 text-slate-700 whitespace-nowrap">
                      {q.topic}
                    </td>
                    <td className="px-4 py-4 text-slate-600 whitespace-nowrap">
                      {q.type}
                    </td>
                    <td className="px-4 py-4">
                      <DifficultyText difficulty={q.difficulty} />
                    </td>
                    <td className="px-4 py-4 text-right font-mono text-[13px] font-semibold text-[#0B1E3D] tabular-nums whitespace-nowrap">
                      {q.marks}
                    </td>
                    <td className="py-4 pl-4 pr-6 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(q)}
                          aria-label="Edit question"
                          title="Edit question"
                          className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#0B1E3D]"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingQuestion(q)}
                          aria-label="Delete question"
                          title="Delete question"
                          className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Add / Edit Question Modal */}
      <QuestionFormModal
        open={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        title={editingQuestion ? 'Edit Question' : 'Add Question to Bank'}
        description={
          editingQuestion
            ? 'Changes apply immediately in the local Question Bank.'
            : 'Add a structured Computer Science question for future paper generation.'
        }
        initialValues={editingQuestion}
        availableUnits={availableUnits}
        submitLabel={editingQuestion ? 'Update Question' : 'Add Question'}
        onSave={handleSave}
      />

      {/* Delete Confirmation Modal */}
      <Modal
        open={deletingQuestion !== null}
        onClose={() => setDeletingQuestion(null)}
        title="Delete Question"
        description="This removes the question from your local Question Bank."
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setDeletingQuestion(null)}
              className="h-9 rounded-lg border border-slate-200 bg-white px-4 text-[13px] font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (deletingQuestion) {
                  onDeleteQuestion(deletingQuestion.id);
                }
                setDeletingQuestion(null);
              }}
              className="h-9 rounded-lg bg-rose-700 px-4 text-[13px] font-medium text-white hover:bg-rose-800"
            >
              Delete Question
            </button>
          </>
        }
      >
        <p className="text-[14px] leading-relaxed text-slate-700">
          Are you sure you want to remove the following question?
        </p>
        {deletingQuestion && (
          <p className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-[13px] text-[#0B1E3D]">
            {deletingQuestion.text}
          </p>
        )}
      </Modal>
    </div>
  );
}
