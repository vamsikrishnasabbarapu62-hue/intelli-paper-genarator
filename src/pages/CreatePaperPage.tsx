import { AlertCircle, AlertTriangle, CheckCircle2, FilePlus2, Plus, RotateCcw } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import {
  DEFAULT_CS_UNITS,
  DIFFICULTIES,
  Difficulty,
  PaperConfigInput,
  QUESTION_TYPES,
  Question,
  QuestionType,
  UnitAllocation,
} from '../types/exam';

interface CreatePaperPageProps {
  questions: Question[];
  onGenerate: (config: PaperConfigInput) => void;
}

const DURATION_PRESETS = ['1 Hour', '1 Hour 30 Minutes', '2 Hours', '2 Hours 30 Minutes', '3 Hours'];

export function CreatePaperPage({ questions, onGenerate }: CreatePaperPageProps) {
  // Collect all known syllabus units from question bank + defaults
  const baseUnits = useMemo(() => {
    const set = new Set<string>(DEFAULT_CS_UNITS);
    questions.forEach((q) => set.add(q.unit));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [questions]);

  const [customUnits, setCustomUnits] = useState<string[]>([]);
  const [newUnitName, setNewUnitName] = useState('');

  const allUnits = useMemo(
    () => Array.from(new Set([...baseUnits, ...customUnits])),
    [baseUnits, customUnits]
  );

  const [examName, setExamName] = useState('End-Semester Examination — Core Computer Science');
  const [institutionName, setInstitutionName] = useState('St. Xavier Institute of Technology');
  const [subject, setSubject] = useState('Computer Science');
  const [classOrSemester, setClassOrSemester] = useState('B.Tech CSE · Semester IV');
  const [duration, setDuration] = useState('2 Hours 30 Minutes');
  const [maxMarks, setMaxMarks] = useState<string>('50');
  const [totalQuestions, setTotalQuestions] = useState<string>('10');

  const [selectedUnits, setSelectedUnits] = useState<string[]>(DEFAULT_CS_UNITS.slice(0, 3));
  const [unitMarksMap, setUnitMarksMap] = useState<Record<string, string>>({
    [DEFAULT_CS_UNITS[0]]: '16',
    [DEFAULT_CS_UNITS[1]]: '17',
    [DEFAULT_CS_UNITS[2]]: '17',
    [DEFAULT_CS_UNITS[3]]: '0',
    [DEFAULT_CS_UNITS[4]]: '0',
  });

  const [selectedTypes, setSelectedTypes] = useState<QuestionType[]>([
    'MCQ',
    'Short Answer',
    'Long Answer',
  ]);
  const [selectedDifficulties, setSelectedDifficulties] = useState<Difficulty[]>([
    'Easy',
    'Medium',
    'Hard',
  ]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const parsedMaxMarks = Number(maxMarks) || 0;
  const parsedTotalQuestions = Number(totalQuestions) || 0;

  const allocatedMarksSum = useMemo(() => {
    return selectedUnits.reduce((sum, unit) => {
      const val = Number(unitMarksMap[unit] ?? 0);
      return sum + (Number.isFinite(val) ? val : 0);
    }, 0);
  }, [selectedUnits, unitMarksMap]);

  const marksMismatch = allocatedMarksSum - parsedMaxMarks;

  // Count how many questions strictly match the selected filters
  const availableMatchingCount = useMemo(() => {
    return questions.filter(
      (q) =>
        selectedUnits.includes(q.unit) &&
        selectedTypes.includes(q.type) &&
        selectedDifficulties.includes(q.difficulty)
    ).length;
  }, [questions, selectedUnits, selectedTypes, selectedDifficulties]);

  const availableInUnitsCount = useMemo(() => {
    return questions.filter((q) => selectedUnits.includes(q.unit)).length;
  }, [questions, selectedUnits]);

  const toggleUnit = (unit: string) => {
    setSelectedUnits((prev) => {
      const exists = prev.includes(unit);
      const next = exists ? prev.filter((u) => u !== unit) : [...prev, unit];
      if (!exists && !unitMarksMap[unit]) {
        setUnitMarksMap((m) => ({ ...m, [unit]: '0' }));
      }
      return next;
    });
    if (errors.selectedUnits) {
      setErrors((prev) => ({ ...prev, selectedUnits: '' }));
    }
  };

  const handleAddCustomUnit = () => {
    const trimmed = newUnitName.trim();
    if (!trimmed) return;
    if (!allUnits.includes(trimmed)) {
      setCustomUnits((prev) => [...prev, trimmed]);
    }
    if (!selectedUnits.includes(trimmed)) {
      setSelectedUnits((prev) => [...prev, trimmed]);
    }
    setUnitMarksMap((prev) => ({ ...prev, [trimmed]: prev[trimmed] ?? '0' }));
    setNewUnitName('');
  };

  const distributeMarksEvenly = () => {
    if (selectedUnits.length === 0 || parsedMaxMarks <= 0) return;
    const base = Math.floor(parsedMaxMarks / selectedUnits.length);
    const remainder = parsedMaxMarks % selectedUnits.length;
    const nextMap: Record<string, string> = { ...unitMarksMap };
    selectedUnits.forEach((unit, idx) => {
      nextMap[unit] = String(base + (idx < remainder ? 1 : 0));
    });
    setUnitMarksMap(nextMap);
    if (errors.unitMarks) {
      setErrors((prev) => ({ ...prev, unitMarks: '' }));
    }
  };

  const toggleType = (type: QuestionType) => {
    setSelectedTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
    if (errors.selectedTypes) {
      setErrors((prev) => ({ ...prev, selectedTypes: '' }));
    }
  };

  const toggleDifficulty = (diff: Difficulty) => {
    setSelectedDifficulties((prev) =>
      prev.includes(diff) ? prev.filter((d) => d !== diff) : [...prev, diff]
    );
    if (errors.selectedDifficulties) {
      setErrors((prev) => ({ ...prev, selectedDifficulties: '' }));
    }
  };

  const handleReset = () => {
    setExamName('');
    setInstitutionName('');
    setSubject('');
    setClassOrSemester('');
    setDuration('2 Hours');
    setMaxMarks('50');
    setTotalQuestions('8');
    setSelectedUnits(DEFAULT_CS_UNITS.slice(0, 2));
    setUnitMarksMap({
      [DEFAULT_CS_UNITS[0]]: '25',
      [DEFAULT_CS_UNITS[1]]: '25',
    });
    setSelectedTypes(['MCQ', 'Short Answer', 'Long Answer']);
    setSelectedDifficulties(['Easy', 'Medium', 'Hard']);
    setErrors({});
  };

  const validate = (): boolean => {
    const nextErrors: Record<string, string> = {};

    if (!examName.trim()) {
      nextErrors.examName = 'Enter an examination name.';
    }
    if (!institutionName.trim()) {
      nextErrors.institutionName = 'Enter the institution or college name.';
    }
    if (!subject.trim()) {
      nextErrors.subject = 'Enter the subject name.';
    }
    if (!classOrSemester.trim()) {
      nextErrors.classOrSemester = 'Enter the class or semester.';
    }
    if (!duration.trim()) {
      nextErrors.duration = 'Specify the examination duration.';
    }
    if (!Number.isFinite(parsedMaxMarks) || parsedMaxMarks < 5 || parsedMaxMarks > 300) {
      nextErrors.maxMarks = 'Maximum marks must be between 5 and 300.';
    }
    if (
      !Number.isFinite(parsedTotalQuestions) ||
      parsedTotalQuestions < 1 ||
      parsedTotalQuestions > Math.max(1, questions.length)
    ) {
      nextErrors.totalQuestions = `Enter between 1 and ${questions.length} questions.`;
    }
    if (selectedUnits.length === 0) {
      nextErrors.selectedUnits = 'Select at least one syllabus unit.';
    } else if (allocatedMarksSum !== parsedMaxMarks) {
      nextErrors.unitMarks = `Unit-wise marks sum to ${allocatedMarksSum}, which must equal maximum marks (${parsedMaxMarks}). Use "Distribute Evenly" or adjust values.`;
    } else {
      const hasNegative = selectedUnits.some((u) => Number(unitMarksMap[u] ?? 0) < 0);
      if (hasNegative) {
        nextErrors.unitMarks = 'Unit marks cannot be negative.';
      }
    }
    if (selectedTypes.length === 0) {
      nextErrors.selectedTypes = 'Select at least one question type.';
    }
    if (selectedDifficulties.length === 0) {
      nextErrors.selectedDifficulties = 'Select at least one difficulty level.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const unitAllocations: UnitAllocation[] = selectedUnits.map((unit) => ({
      unit,
      targetMarks: Math.max(0, Math.round(Number(unitMarksMap[unit] ?? 0))),
    }));

    onGenerate({
      examName,
      institutionName,
      subject,
      classOrSemester,
      duration,
      maxMarks: Math.round(parsedMaxMarks),
      totalQuestions: Math.round(parsedTotalQuestions),
      selectedUnits,
      unitAllocations,
      selectedTypes,
      selectedDifficulties,
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="mx-auto max-w-[1280px]">
      <div className="mb-6">
        <h2 className="text-[22px] font-bold tracking-tight text-[#0B1E3D]">
          Create Question Paper
        </h2>
        <p className="mt-1 text-[14px] text-slate-600">
          Define examination details, unit-wise marks allocation, and difficulty mix to assemble
          a structured draft paper from your Question Bank.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left: Configuration Form */}
        <div className="space-y-6 lg:col-span-8">
          {/* Section 1: Examination Details */}
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="text-[15.5px] font-semibold text-[#0B1E3D] pb-4 border-b border-slate-100">
              1. Examination Details
            </h3>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label
                  htmlFor="exam-name"
                  className="mb-1.5 block text-[13px] font-medium text-[#0B1E3D]"
                >
                  Examination Name <span className="text-rose-600">*</span>
                </label>
                <input
                  id="exam-name"
                  type="text"
                  value={examName}
                  onChange={(e) => {
                    setExamName(e.target.value);
                    if (errors.examName) setErrors((p) => ({ ...p, examName: '' }));
                  }}
                  placeholder="e.g., End-Semester Examination — Data Structures"
                  className={`h-10 w-full rounded-lg border px-3.5 text-[14px] text-[#111C30] ${
                    errors.examName ? 'border-rose-400 bg-rose-50/30' : 'border-slate-200 hover:border-slate-300'
                  }`}
                />
                {errors.examName && (
                  <p className="mt-1 flex items-center gap-1.5 text-[12px] text-rose-600">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {errors.examName}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="institution-name"
                  className="mb-1.5 block text-[13px] font-medium text-[#0B1E3D]"
                >
                  Institution Name <span className="text-rose-600">*</span>
                </label>
                <input
                  id="institution-name"
                  type="text"
                  value={institutionName}
                  onChange={(e) => {
                    setInstitutionName(e.target.value);
                    if (errors.institutionName) setErrors((p) => ({ ...p, institutionName: '' }));
                  }}
                  placeholder="e.g., St. Xavier Institute of Technology"
                  className={`h-10 w-full rounded-lg border px-3.5 text-[14px] text-[#111C30] ${
                    errors.institutionName ? 'border-rose-400 bg-rose-50/30' : 'border-slate-200 hover:border-slate-300'
                  }`}
                />
                {errors.institutionName && (
                  <p className="mt-1 flex items-center gap-1.5 text-[12px] text-rose-600">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {errors.institutionName}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="subject"
                  className="mb-1.5 block text-[13px] font-medium text-[#0B1E3D]"
                >
                  Subject <span className="text-rose-600">*</span>
                </label>
                <input
                  id="subject"
                  type="text"
                  value={subject}
                  onChange={(e) => {
                    setSubject(e.target.value);
                    if (errors.subject) setErrors((p) => ({ ...p, subject: '' }));
                  }}
                  placeholder="e.g., Computer Science"
                  className={`h-10 w-full rounded-lg border px-3.5 text-[14px] text-[#111C30] ${
                    errors.subject ? 'border-rose-400 bg-rose-50/30' : 'border-slate-200 hover:border-slate-300'
                  }`}
                />
                {errors.subject && (
                  <p className="mt-1 text-[12px] text-rose-600">{errors.subject}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="class-semester"
                  className="mb-1.5 block text-[13px] font-medium text-[#0B1E3D]"
                >
                  Class or Semester <span className="text-rose-600">*</span>
                </label>
                <input
                  id="class-semester"
                  type="text"
                  value={classOrSemester}
                  onChange={(e) => {
                    setClassOrSemester(e.target.value);
                    if (errors.classOrSemester) setErrors((p) => ({ ...p, classOrSemester: '' }));
                  }}
                  placeholder="e.g., B.Tech CSE · Semester IV"
                  className={`h-10 w-full rounded-lg border px-3.5 text-[14px] text-[#111C30] ${
                    errors.classOrSemester ? 'border-rose-400 bg-rose-50/30' : 'border-slate-200 hover:border-slate-300'
                  }`}
                />
                {errors.classOrSemester && (
                  <p className="mt-1 text-[12px] text-rose-600">{errors.classOrSemester}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="duration"
                  className="mb-1.5 block text-[13px] font-medium text-[#0B1E3D]"
                >
                  Examination Duration <span className="text-rose-600">*</span>
                </label>
                <select
                  id="duration"
                  value={DURATION_PRESETS.includes(duration) ? duration : 'custom'}
                  onChange={(e) => {
                    if (e.target.value !== 'custom') setDuration(e.target.value);
                    if (errors.duration) setErrors((p) => ({ ...p, duration: '' }));
                  }}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-[14px] text-[#111C30] hover:border-slate-300"
                >
                  {DURATION_PRESETS.map((preset) => (
                    <option key={preset} value={preset}>
                      {preset}
                    </option>
                  ))}
                </select>
                {errors.duration && (
                  <p className="mt-1 text-[12px] text-rose-600">{errors.duration}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="max-marks"
                    className="mb-1.5 block text-[13px] font-medium text-[#0B1E3D]"
                  >
                    Maximum Marks <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="max-marks"
                    type="number"
                    min={5}
                    max={300}
                    value={maxMarks}
                    onChange={(e) => {
                      setMaxMarks(e.target.value);
                      if (errors.maxMarks) setErrors((p) => ({ ...p, maxMarks: '' }));
                      if (errors.unitMarks) setErrors((p) => ({ ...p, unitMarks: '' }));
                    }}
                    className={`h-10 w-full rounded-lg border px-3.5 font-mono text-[14px] tabular-nums text-[#111C30] ${
                      errors.maxMarks ? 'border-rose-400 bg-rose-50/30' : 'border-slate-200 hover:border-slate-300'
                    }`}
                  />
                  {errors.maxMarks && (
                    <p className="mt-1 text-[12px] text-rose-600">{errors.maxMarks}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="num-questions"
                    className="mb-1.5 block text-[13px] font-medium text-[#0B1E3D]"
                  >
                    No. of Questions <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="num-questions"
                    type="number"
                    min={1}
                    max={Math.max(1, questions.length)}
                    value={totalQuestions}
                    onChange={(e) => {
                      setTotalQuestions(e.target.value);
                      if (errors.totalQuestions) setErrors((p) => ({ ...p, totalQuestions: '' }));
                    }}
                    className={`h-10 w-full rounded-lg border px-3.5 font-mono text-[14px] tabular-nums text-[#111C30] ${
                      errors.totalQuestions ? 'border-rose-400 bg-rose-50/30' : 'border-slate-200 hover:border-slate-300'
                    }`}
                  />
                  {errors.totalQuestions && (
                    <p className="mt-1 text-[12px] text-rose-600">{errors.totalQuestions}</p>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Section 2: Syllabus Units & Unit-wise Marks Allocation */}
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-[15.5px] font-semibold text-[#0B1E3D]">
                  2. Syllabus Units &amp; Unit-wise Marks Allocation
                </h3>
                <p className="mt-0.5 text-[12.5px] text-slate-500">
                  Select units to cover and assign target marks totaling {parsedMaxMarks || 0}.
                </p>
              </div>
              <button
                type="button"
                onClick={distributeMarksEvenly}
                disabled={selectedUnits.length === 0 || parsedMaxMarks <= 0}
                className="h-8 rounded-lg border border-slate-200 bg-white px-3 text-[12.5px] font-medium text-[#5244B8] transition-colors hover:bg-[#F3F1FC] disabled:opacity-40 whitespace-nowrap"
              >
                Distribute Evenly
              </button>
            </div>

            <div className="mt-4 divide-y divide-slate-100">
              {allUnits.map((unit) => {
                const isSelected = selectedUnits.includes(unit);
                const countInBank = questions.filter((q) => q.unit === unit).length;

                return (
                  <div
                    key={unit}
                    className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <label className="flex cursor-pointer items-start gap-3 min-w-0">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleUnit(unit)}
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#6356C7] accent-[#6356C7]"
                      />
                      <span className="min-w-0">
                        <span
                          className={`block text-[13.5px] font-medium ${
                            isSelected ? 'text-[#0B1E3D]' : 'text-slate-600'
                          }`}
                        >
                          {unit}
                        </span>
                        <span className="block text-[12px] text-slate-400 tabular-nums">
                          {countInBank} {countInBank === 1 ? 'question' : 'questions'} in bank
                        </span>
                      </span>
                    </label>

                    {isSelected && (
                      <div className="flex items-center gap-2 pl-7 sm:pl-0 shrink-0">
                        <label
                          htmlFor={`unit-marks-${unit}`}
                          className="text-[12px] text-slate-500 whitespace-nowrap"
                        >
                          Target marks
                        </label>
                        <input
                          id={`unit-marks-${unit}`}
                          type="number"
                          min={0}
                          max={parsedMaxMarks || 300}
                          value={unitMarksMap[unit] ?? '0'}
                          onChange={(e) => {
                            setUnitMarksMap((prev) => ({ ...prev, [unit]: e.target.value }));
                            if (errors.unitMarks) setErrors((p) => ({ ...p, unitMarks: '' }));
                          }}
                          className="h-9 w-20 rounded-md border border-slate-200 px-2.5 text-right font-mono text-[13.5px] tabular-nums text-[#0B1E3D] hover:border-slate-300"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Add custom unit */}
            <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-4 sm:flex-row">
              <input
                type="text"
                value={newUnitName}
                onChange={(e) => setNewUnitName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomUnit();
                  }
                }}
                placeholder="Add another syllabus unit (e.g., Unit 6: Software Engineering)"
                className="h-9 flex-1 rounded-lg border border-slate-200 px-3 text-[13.5px] text-[#111C30] placeholder:text-slate-400"
              />
              <button
                type="button"
                onClick={handleAddCustomUnit}
                disabled={!newUnitName.trim()}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-[13px] font-medium text-[#0B1E3D] transition-colors hover:bg-slate-100 disabled:opacity-40 whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Unit</span>
              </button>
            </div>

            {errors.selectedUnits && (
              <p className="mt-3 flex items-center gap-1.5 text-[12.5px] text-rose-600">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {errors.selectedUnits}
              </p>
            )}
            {errors.unitMarks && (
              <p className="mt-3 flex items-center gap-1.5 text-[12.5px] text-rose-600">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {errors.unitMarks}
              </p>
            )}
          </section>

          {/* Section 3: Question Types & Difficulty Levels */}
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="text-[15.5px] font-semibold text-[#0B1E3D] pb-4 border-b border-slate-100">
              3. Question Types &amp; Difficulty Levels
            </h3>

            <div className="mt-5 grid gap-6 sm:grid-cols-2">
              <div>
                <p className="mb-2.5 text-[13px] font-medium text-[#0B1E3D]">
                  Question Types <span className="text-rose-600">*</span>
                </p>
                <div className="space-y-2">
                  {QUESTION_TYPES.map((type) => {
                    const checked = selectedTypes.includes(type);
                    const sectionHint =
                      type === 'MCQ'
                        ? 'Section A · Objective'
                        : type === 'Short Answer'
                          ? 'Section B · Concise'
                          : 'Section C · Analytical';

                    return (
                      <label
                        key={type}
                        className={`flex cursor-pointer items-center justify-between rounded-lg border px-3.5 py-2.5 transition-colors ${
                          checked
                            ? 'border-[#6356C7] bg-[#F3F1FC]/60'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleType(type)}
                            className="h-4 w-4 rounded accent-[#6356C7]"
                          />
                          <span className="text-[13.5px] font-medium text-[#0B1E3D]">
                            {type}
                          </span>
                        </span>
                        <span className="text-[12px] text-slate-500">{sectionHint}</span>
                      </label>
                    );
                  })}
                </div>
                {errors.selectedTypes && (
                  <p className="mt-2 text-[12px] text-rose-600">{errors.selectedTypes}</p>
                )}
              </div>

              <div>
                <p className="mb-2.5 text-[13px] font-medium text-[#0B1E3D]">
                  Difficulty Levels <span className="text-rose-600">*</span>
                </p>
                <div className="space-y-2">
                  {DIFFICULTIES.map((diff) => {
                    const checked = selectedDifficulties.includes(diff);
                    const count = questions.filter((q) => q.difficulty === diff).length;

                    return (
                      <label
                        key={diff}
                        className={`flex cursor-pointer items-center justify-between rounded-lg border px-3.5 py-2.5 transition-colors ${
                          checked
                            ? 'border-[#6356C7] bg-[#F3F1FC]/60'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleDifficulty(diff)}
                            className="h-4 w-4 rounded accent-[#6356C7]"
                          />
                          <span className="text-[13.5px] font-medium text-[#0B1E3D]">
                            {diff}
                          </span>
                        </span>
                        <span className="font-mono text-[12px] text-slate-500 tabular-nums">
                          {count} available
                        </span>
                      </label>
                    );
                  })}
                </div>
                {errors.selectedDifficulties && (
                  <p className="mt-2 text-[12px] text-rose-600">{errors.selectedDifficulties}</p>
                )}
              </div>
            </div>
          </section>
        </div>

        {/* Right: Sticky Summary & Generate Panel */}
        <aside className="rounded-xl border border-slate-200 bg-white p-6 lg:sticky lg:top-22 lg:col-span-4">
          <h3 className="text-[15.5px] font-semibold text-[#0B1E3D] pb-4 border-b border-slate-100">
            Blueprint Summary
          </h3>

          <dl className="mt-4 space-y-3 text-[13.5px]">
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-slate-500">Maximum Marks</dt>
              <dd className="font-mono font-semibold text-[#0B1E3D] tabular-nums">
                {parsedMaxMarks || 0}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-slate-500">Unit Marks Allocated</dt>
              <dd
                className={`font-mono font-semibold tabular-nums ${
                  marksMismatch === 0 ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {allocatedMarksSum}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-slate-500">Requested Questions</dt>
              <dd className="font-mono font-semibold text-[#0B1E3D] tabular-nums">
                {parsedTotalQuestions || 0}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-slate-500">Exact Matches in Bank</dt>
              <dd className="font-mono font-semibold text-[#5244B8] tabular-nums">
                {availableMatchingCount}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-slate-500">Selected Units</dt>
              <dd className="font-mono text-[#0B1E3D] tabular-nums">
                {selectedUnits.length}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-slate-500">Duration</dt>
              <dd className="text-right font-medium text-[#0B1E3D]">{duration || '—'}</dd>
            </div>
          </dl>

          {/* Live Validation Status */}
          <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-[12.5px]">
            {marksMismatch === 0 && parsedMaxMarks > 0 ? (
              <div className="flex items-start gap-2 text-emerald-700">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>Unit-wise marks match maximum marks exactly.</span>
              </div>
            ) : (
              <div className="flex items-start gap-2 text-amber-700">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Unit allocation is {Math.abs(marksMismatch)} marks{' '}
                  {marksMismatch > 0 ? 'above' : 'below'} the {parsedMaxMarks} mark target.
                </span>
              </div>
            )}

            {parsedTotalQuestions > availableMatchingCount && (
              <div className="flex items-start gap-2 text-amber-700">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Only {availableMatchingCount} exact matches found ({availableInUnitsCount} total
                  in selected units). Remaining slots will draw closest alternatives.
                </span>
              </div>
            )}
          </div>

          <div className="mt-6 space-y-2.5">
            <button
              type="submit"
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#6356C7] px-5 text-[14px] font-semibold text-white transition-colors hover:bg-[#5244B8]"
            >
              <FilePlus2 className="h-4 w-4" />
              <span>Generate Paper</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 text-[13px] font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-[#0B1E3D]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Form</span>
            </button>
          </div>

          <p className="mt-4 text-[11.5px] leading-relaxed text-slate-500">
            Selects matching questions from the local sample Question Bank and opens the
            Question Paper Preview for manual review and approval.
          </p>
        </aside>
      </div>
    </form>
  );
}
