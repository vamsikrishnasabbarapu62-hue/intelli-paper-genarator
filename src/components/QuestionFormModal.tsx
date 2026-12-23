import { AlertCircle } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import {
  DEFAULT_CS_UNITS,
  DIFFICULTIES,
  Difficulty,
  QUESTION_TYPES,
  Question,
  QuestionType,
} from '../types/exam';
import { Modal } from './Modal';

export interface QuestionFormValues {
  text: string;
  subject: string;
  unit: string;
  topic: string;
  marks: number;
  difficulty: Difficulty;
  type: QuestionType;
  options?: string[];
}

interface QuestionFormModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  initialValues?: Partial<QuestionFormValues> | Question | null;
  availableUnits?: string[];
  showSubjectField?: boolean;
  submitLabel?: string;
  onSave: (values: QuestionFormValues) => void;
}

const DEFAULT_OPTIONS = ['', '', '', ''];

export function QuestionFormModal({
  open,
  onClose,
  title,
  description,
  initialValues,
  availableUnits = DEFAULT_CS_UNITS,
  showSubjectField = true,
  submitLabel = 'Save Question',
  onSave,
}: QuestionFormModalProps) {
  const [text, setText] = useState('');
  const [subject, setSubject] = useState('Computer Science');
  const [unit, setUnit] = useState(availableUnits[0] || DEFAULT_CS_UNITS[0]);
  const [topic, setTopic] = useState('');
  const [marks, setMarks] = useState('5');
  const [difficulty, setDifficulty] = useState<Difficulty>('Medium');
  const [type, setType] = useState<QuestionType>('Short Answer');
  const [options, setOptions] = useState<string[]>(DEFAULT_OPTIONS);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setText(initialValues?.text ?? '');
    setSubject((initialValues as Question)?.subject ?? 'Computer Science');
    setUnit(initialValues?.unit ?? availableUnits[0] ?? DEFAULT_CS_UNITS[0]);
    setTopic(initialValues?.topic ?? '');
    setMarks(String(initialValues?.marks ?? (initialValues?.type === 'MCQ' ? 2 : 5)));
    setDifficulty(initialValues?.difficulty ?? 'Medium');
    setType(initialValues?.type ?? 'Short Answer');
    if (initialValues?.options && initialValues.options.length > 0) {
      const padded = [...initialValues.options];
      while (padded.length < 4) padded.push('');
      setOptions(padded.slice(0, 4));
    } else {
      setOptions([...DEFAULT_OPTIONS]);
    }
    setErrors({});
  }, [open, initialValues, availableUnits]);

  const handleTypeChange = (nextType: QuestionType) => {
    setType(nextType);
    // Sensible mark default when creating a brand new question
    if (!initialValues?.marks) {
      if (nextType === 'MCQ') setMarks('2');
      else if (nextType === 'Short Answer') setMarks('5');
      else setMarks('10');
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};

    if (text.trim().length < 8) {
      nextErrors.text = 'Please enter a clear question (at least 8 characters).';
    }
    if (showSubjectField && !subject.trim()) {
      nextErrors.subject = 'Subject is required.';
    }
    if (!unit.trim()) {
      nextErrors.unit = 'Syllabus unit is required.';
    }
    if (!topic.trim()) {
      nextErrors.topic = 'Topic is required.';
    }
    const parsedMarks = Number(marks);
    if (!Number.isFinite(parsedMarks) || parsedMarks < 1 || parsedMarks > 50) {
      nextErrors.marks = 'Marks must be between 1 and 50.';
    }

    let cleanedOptions: string[] | undefined;
    if (type === 'MCQ') {
      cleanedOptions = options.map((opt) => opt.trim()).filter(Boolean);
      if (cleanedOptions.length < 2) {
        nextErrors.options = 'Provide at least two answer choices for an MCQ.';
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    onSave({
      text: text.trim(),
      subject: subject.trim() || 'Computer Science',
      unit: unit.trim(),
      topic: topic.trim(),
      marks: Math.round(parsedMarks),
      difficulty,
      type,
      options: cleanedOptions,
    });
    onClose();
  };

  const unitOptions = Array.from(
    new Set([...availableUnits, ...(unit ? [unit] : [])])
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-slate-200 bg-white px-4 text-[13px] font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="question-form"
            className="h-9 rounded-lg bg-[#0B1E3D] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[#132B52]"
          >
            {submitLabel}
          </button>
        </>
      }
    >
      <form id="question-form" onSubmit={handleSubmit} className="space-y-4">
        {/* Question text */}
        <div>
          <label
            htmlFor="q-text"
            className="mb-1.5 block text-[13px] font-medium text-[#0B1E3D]"
          >
            Question Text <span className="text-rose-600">*</span>
          </label>
          <textarea
            id="q-text"
            rows={3}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (errors.text) setErrors((prev) => ({ ...prev, text: '' }));
            }}
            placeholder="Write the complete examination question..."
            className={`w-full rounded-lg border px-3.5 py-2.5 text-[14px] leading-relaxed text-[#111C30] placeholder:text-slate-400 transition-colors ${
              errors.text
                ? 'border-rose-400 bg-rose-50/30'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          />
          {errors.text && (
            <p className="mt-1 flex items-center gap-1.5 text-[12px] text-rose-600">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              {errors.text}
            </p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {showSubjectField && (
            <div>
              <label
                htmlFor="q-subject"
                className="mb-1.5 block text-[13px] font-medium text-[#0B1E3D]"
              >
                Subject <span className="text-rose-600">*</span>
              </label>
              <input
                id="q-subject"
                type="text"
                value={subject}
                onChange={(e) => {
                  setSubject(e.target.value);
                  if (errors.subject) setErrors((prev) => ({ ...prev, subject: '' }));
                }}
                placeholder="e.g., Computer Science"
                className={`h-10 w-full rounded-lg border px-3.5 text-[14px] text-[#111C30] ${
                  errors.subject ? 'border-rose-400' : 'border-slate-200 hover:border-slate-300'
                }`}
              />
              {errors.subject && (
                <p className="mt-1 text-[12px] text-rose-600">{errors.subject}</p>
              )}
            </div>
          )}

          <div className={showSubjectField ? '' : 'sm:col-span-2'}>
            <label
              htmlFor="q-topic"
              className="mb-1.5 block text-[13px] font-medium text-[#0B1E3D]"
            >
              Topic <span className="text-rose-600">*</span>
            </label>
            <input
              id="q-topic"
              type="text"
              value={topic}
              onChange={(e) => {
                setTopic(e.target.value);
                if (errors.topic) setErrors((prev) => ({ ...prev, topic: '' }));
              }}
              placeholder="e.g., Normalization, Graph Traversal"
              className={`h-10 w-full rounded-lg border px-3.5 text-[14px] text-[#111C30] ${
                errors.topic ? 'border-rose-400' : 'border-slate-200 hover:border-slate-300'
              }`}
            />
            {errors.topic && (
              <p className="mt-1 text-[12px] text-rose-600">{errors.topic}</p>
            )}
          </div>
        </div>

        {/* Unit */}
        <div>
          <label
            htmlFor="q-unit"
            className="mb-1.5 block text-[13px] font-medium text-[#0B1E3D]"
          >
            Syllabus Unit <span className="text-rose-600">*</span>
          </label>
          <select
            id="q-unit"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-[14px] text-[#111C30] hover:border-slate-300"
          >
            {unitOptions.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </div>

        {/* Type, Difficulty, Marks */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="q-type"
              className="mb-1.5 block text-[13px] font-medium text-[#0B1E3D]"
            >
              Question Type
            </label>
            <select
              id="q-type"
              value={type}
              onChange={(e) => handleTypeChange(e.target.value as QuestionType)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-[14px] text-[#111C30] hover:border-slate-300"
            >
              {QUESTION_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="q-difficulty"
              className="mb-1.5 block text-[13px] font-medium text-[#0B1E3D]"
            >
              Difficulty
            </label>
            <select
              id="q-difficulty"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as Difficulty)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-[14px] text-[#111C30] hover:border-slate-300"
            >
              {DIFFICULTIES.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="q-marks"
              className="mb-1.5 block text-[13px] font-medium text-[#0B1E3D]"
            >
              Marks <span className="text-rose-600">*</span>
            </label>
            <input
              id="q-marks"
              type="number"
              min={1}
              max={50}
              value={marks}
              onChange={(e) => {
                setMarks(e.target.value);
                if (errors.marks) setErrors((prev) => ({ ...prev, marks: '' }));
              }}
              className={`h-10 w-full rounded-lg border px-3.5 font-mono text-[14px] tabular-nums text-[#111C30] ${
                errors.marks ? 'border-rose-400' : 'border-slate-200 hover:border-slate-300'
              }`}
            />
            {errors.marks && (
              <p className="mt-1 text-[12px] text-rose-600">{errors.marks}</p>
            )}
          </div>
        </div>

        {/* MCQ Choices */}
        {type === 'MCQ' && (
          <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4">
            <p className="mb-2.5 text-[13px] font-medium text-[#0B1E3D]">
              Answer Choices <span className="font-normal text-slate-500">(at least 2 required)</span>
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {options.map((opt, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="w-6 shrink-0 font-mono text-[12px] font-medium text-slate-500">
                    ({String.fromCharCode(65 + idx)})
                  </span>
                  <input
                    type="text"
                    value={opt}
                    onChange={(e) => {
                      const next = [...options];
                      next[idx] = e.target.value;
                      setOptions(next);
                      if (errors.options) setErrors((prev) => ({ ...prev, options: '' }));
                    }}
                    placeholder={`Option ${String.fromCharCode(65 + idx)}`}
                    className="h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-[13.5px] text-[#111C30]"
                  />
                </div>
              ))}
            </div>
            {errors.options && (
              <p className="mt-2 flex items-center gap-1.5 text-[12px] text-rose-600">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                {errors.options}
              </p>
            )}
          </div>
        )}
      </form>
    </Modal>
  );
}
