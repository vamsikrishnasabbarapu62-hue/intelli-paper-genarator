import type { IQuestionPaperDocument } from '../models/QuestionPaper.model.js';
import type { AuthUser, ExamQuestion } from '../types/exam.types.js';
import { QuestionType } from '../types/exam.types.js';

export interface ExportSection {
  sectionCode: string;
  title: string;
  questionType: QuestionType;
  instruction: string;
  questionCount: number;
  sectionMarks: number;
  questions: Array<{
    number: number;
    id?: string;
    text: string;
    marks: number;
    unitNumber: number;
    unitTitle?: string;
    topic: string;
    difficulty: string;
    options?: string[];
    bloomLevel?: string;
    answer?: string;
    explanation?: string;
  }>;
}

export interface ExportPaperPayload {
  paperId: string;
  header: {
    institution: string;
    department: string;
    examTitle: string;
    subject: string;
    courseCode: string;
    totalMarks: number;
    durationMinutes: number;
    difficulty: string;
    status: string;
    preparedBy: string;
    generatedAt: string;
  };
  instructions: string[];
  sections: ExportSection[];
  answerKeyIncluded: boolean;
  validationSummary?: IQuestionPaperDocument['validationSummary'];
  totals: {
    questionCount: number;
    totalMarks: number;
  };
}

const SECTION_META: Record<QuestionType, { code: string; title: string; instruction: string }> = {
  [QuestionType.MCQ]: {
    code: 'A',
    title: 'Section A — Multiple Choice Questions',
    instruction: 'Choose the most appropriate option for each question.',
  },
  [QuestionType.SHORT_ANSWER]: {
    code: 'B',
    title: 'Section B — Short Answer Questions',
    instruction: 'Answer each question concisely with clear key points.',
  },
  [QuestionType.LONG_ANSWER]: {
    code: 'C',
    title: 'Section C — Long Answer Questions',
    instruction: 'Answer each question in detail with supporting explanations or diagrams where appropriate.',
  },
};

export const buildExportPayload = (
  paper: IQuestionPaperDocument,
  teacher: AuthUser,
  includeAnswers: boolean
): ExportPaperPayload => {
  const orderedTypes: QuestionType[] = [
    QuestionType.MCQ,
    QuestionType.SHORT_ANSWER,
    QuestionType.LONG_ANSWER,
  ];

  let runningNumber = 1;
  let totalActualMarks = 0;
  const sections: ExportSection[] = [];

  for (const type of orderedTypes) {
    const matching = paper.questions.filter((q: ExamQuestion) => q.type === type);
    if (matching.length === 0) continue;

    const meta = SECTION_META[type];
    const sectionMarks = Number(
      matching.reduce((sum, q) => sum + (Number(q.marks) || 0), 0).toFixed(2)
    );
    totalActualMarks += sectionMarks;

    sections.push({
      sectionCode: meta.code,
      title: meta.title,
      questionType: type,
      instruction: meta.instruction,
      questionCount: matching.length,
      sectionMarks,
      questions: matching.map((q) => {
        const item: ExportSection['questions'][number] = {
          number: runningNumber++,
          id: q.id || (q._id ? String(q._id) : undefined),
          text: q.text,
          marks: q.marks,
          unitNumber: q.unitNumber,
          unitTitle: q.unitTitle,
          topic: q.topic,
          difficulty: q.difficulty,
          bloomLevel: q.bloomLevel,
        };
        if (type === QuestionType.MCQ && q.options && q.options.length > 0) {
          item.options = q.options;
        }
        if (includeAnswers) {
          item.answer = q.answer;
          if (q.explanation) {
            item.explanation = q.explanation;
          }
        }
        return item;
      }),
    });
  }

  return {
    paperId: String(paper._id),
    header: {
      institution: teacher.institution || '',
      department: teacher.department || '',
      examTitle: paper.examTitle,
      subject: paper.subject,
      courseCode: paper.courseCode || '',
      totalMarks: paper.totalMarks,
      durationMinutes: paper.durationMinutes,
      difficulty: paper.difficulty,
      status: paper.status,
      preparedBy: teacher.name,
      generatedAt: paper.updatedAt?.toISOString() ?? new Date().toISOString(),
    },
    instructions: paper.instructions ?? [],
    sections,
    answerKeyIncluded: includeAnswers,
    validationSummary: paper.validationSummary,
    totals: {
      questionCount: paper.questions.length,
      totalMarks: Number(totalActualMarks.toFixed(2)),
    },
  };
};

export const formatExportAsPlainText = (exported: ExportPaperPayload): string => {
  const lines: string[] = [];
  if (exported.header.institution) lines.push(exported.header.institution.toUpperCase());
  if (exported.header.department) lines.push(`Department: ${exported.header.department}`);
  lines.push(exported.header.examTitle);
  lines.push(
    `Subject: ${exported.header.subject}${exported.header.courseCode ? ` (${exported.header.courseCode})` : ''}`
  );
  lines.push(
    `Time: ${exported.header.durationMinutes} minutes | Maximum Marks: ${exported.header.totalMarks}`
  );
  lines.push('='.repeat(72));

  if (exported.instructions.length > 0) {
    lines.push('General Instructions:');
    exported.instructions.forEach((inst, idx) => lines.push(`  ${idx + 1}. ${inst}`));
    lines.push('');
  }

  for (const section of exported.sections) {
    lines.push(`${section.title} [${section.sectionMarks} Marks]`);
    lines.push(section.instruction);
    lines.push('-'.repeat(72));
    for (const q of section.questions) {
      lines.push(`Q${q.number}. ${q.text}  [${q.marks} ${q.marks === 1 ? 'Mark' : 'Marks'}]`);
      if (q.options && q.options.length > 0) {
        q.options.forEach((opt, i) => {
          lines.push(`    ${String.fromCharCode(65 + i)}) ${opt}`);
        });
      }
      if (exported.answerKeyIncluded && q.answer) {
        lines.push(`    Answer: ${q.answer}`);
        if (q.explanation) {
          lines.push(`    Notes: ${q.explanation}`);
        }
      }
      lines.push('');
    }
  }

  return lines.join('\n');
};
