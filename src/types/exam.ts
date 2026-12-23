export type PageId =
  | 'dashboard'
  | 'create-paper'
  | 'question-bank'
  | 'paper-preview'
  | 'previous-papers';

export type QuestionType = 'MCQ' | 'Short Answer' | 'Long Answer';

export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export type PaperStatus = 'Draft' | 'Pending Review' | 'Approved';

export interface Question {
  id: string;
  text: string;
  subject: string;
  unit: string;
  topic: string;
  marks: number;
  difficulty: Difficulty;
  type: QuestionType;
  options?: string[];
  answerKey?: string;
}

export interface PaperQuestion {
  paperItemId: string;
  questionId: string;
  text: string;
  unit: string;
  topic: string;
  marks: number;
  difficulty: Difficulty;
  type: QuestionType;
  options?: string[];
}

export interface UnitAllocation {
  unit: string;
  targetMarks: number;
}

export interface ExamPaper {
  id: string;
  examName: string;
  institutionName: string;
  subject: string;
  classOrSemester: string;
  duration: string;
  maxMarks: number;
  createdAt: string;
  status: PaperStatus;
  instructions: string[];
  unitAllocations: UnitAllocation[];
  questions: PaperQuestion[];
}

export interface PaperConfigInput {
  examName: string;
  institutionName: string;
  subject: string;
  classOrSemester: string;
  duration: string;
  maxMarks: number;
  totalQuestions: number;
  selectedUnits: string[];
  unitAllocations: UnitAllocation[];
  selectedTypes: QuestionType[];
  selectedDifficulties: Difficulty[];
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: 'success' | 'info' | 'warning';
}

export const QUESTION_TYPES: QuestionType[] = ['MCQ', 'Short Answer', 'Long Answer'];

export const DIFFICULTIES: Difficulty[] = ['Easy', 'Medium', 'Hard'];

export const PAPER_STATUSES: PaperStatus[] = ['Draft', 'Pending Review', 'Approved'];

export const DEFAULT_CS_UNITS: string[] = [
  'Unit 1: Data Structures & Memory',
  'Unit 2: Algorithms & Complexity',
  'Unit 3: Database Management Systems',
  'Unit 4: Operating Systems',
  'Unit 5: Computer Networks',
];
