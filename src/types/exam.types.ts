import type { Request } from 'express';

export enum DifficultyLevel {
  EASY = 'Easy',
  MEDIUM = 'Medium',
  HARD = 'Hard',
}

export enum QuestionType {
  MCQ = 'MCQ',
  SHORT_ANSWER = 'Short Answer',
  LONG_ANSWER = 'Long Answer',
}

export enum PaperStatus {
  DRAFT = 'draft',
  FINALIZED = 'finalized',
  ARCHIVED = 'archived',
}

export enum TeacherRole {
  TEACHER = 'teacher',
  ADMIN = 'admin',
}

export interface UnitDetail {
  unitNumber: number;
  title: string;
  topics: string[];
  targetMarks?: number;
  weightage?: number;
}

export interface DifficultyDistribution {
  Easy: number;
  Medium: number;
  Hard: number;
}

export interface ExamQuestion {
  _id?: string;
  id?: string;
  text: string;
  type: QuestionType;
  difficulty: DifficultyLevel;
  marks: number;
  unitNumber: number;
  unitTitle?: string;
  topic: string;
  options?: string[];
  answer: string;
  explanation?: string;
  bloomLevel?: string;
  tags?: string[];
}

export interface GeneratePaperInput {
  examTitle?: string;
  courseCode?: string;
  subject: string;
  syllabus: string;
  topics: string[];
  units: UnitDetail[];
  totalMarks: number;
  durationMinutes: number;
  difficulty: DifficultyLevel;
  difficultyDistribution?: DifficultyDistribution;
  questionTypes: QuestionType[];
  instructions?: string[];
  includeAnswerKey?: boolean;
  additionalNotes?: string;
}

export interface ValidationIssue {
  code: string;
  message: string;
  field?: string;
  questionIndices?: number[];
  unitNumber?: number;
}

export interface UnitCoverageMetric {
  unitNumber: number;
  title: string;
  questionCount: number;
  actualMarks: number;
  targetMarks?: number;
  covered: boolean;
}

export interface DifficultyBreakdownMetric {
  Easy: { count: number; marks: number; percentage: number };
  Medium: { count: number; marks: number; percentage: number };
  Hard: { count: number; marks: number; percentage: number };
}

export interface QuestionTypeBreakdownMetric {
  MCQ: { count: number; marks: number };
  'Short Answer': { count: number; marks: number };
  'Long Answer': { count: number; marks: number };
}

export interface DuplicatePair {
  questionIndexA: number;
  questionIndexB: number;
  similarity: number;
  matchType: 'exact' | 'near';
  previewA: string;
  previewB: string;
}

export interface ValidationResult {
  isValid: boolean;
  score: number;
  summary: string;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  metrics: {
    questionCount: number;
    totalMarksExpected: number;
    totalMarksActual: number;
    marksDifference: number;
    unitCoverage: UnitCoverageMetric[];
    difficultyBreakdown: DifficultyBreakdownMetric;
    questionTypeBreakdown: QuestionTypeBreakdownMetric;
    duplicatePairs: DuplicatePair[];
  };
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: TeacherRole;
  department?: string;
  institution?: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

export interface JwtTokenPayload {
  sub: string;
  email: string;
  role: TeacherRole;
  iat?: number;
  exp?: number;
}
