import { INITIAL_PAPERS, INITIAL_QUESTIONS } from '../data/sampleData';
import { ExamPaper, Question } from '../types/exam';

/**
 * Clean service boundary prepared for future backend API integration.
 * For this frontend phase, all operations return deep copies from realistic sample data
 * and state mutations occur purely in React state (no backend or external database calls).
 */
export const examService = {
  getInitialQuestions(): Question[] {
    return INITIAL_QUESTIONS.map((q) => ({
      ...q,
      options: q.options ? [...q.options] : undefined,
    }));
  },

  getInitialPapers(): ExamPaper[] {
    return INITIAL_PAPERS.map((p) => ({
      ...p,
      instructions: [...p.instructions],
      unitAllocations: p.unitAllocations.map((a) => ({ ...a })),
      questions: p.questions.map((q) => ({
        ...q,
        options: q.options ? [...q.options] : undefined,
      })),
    }));
  },

  createQuestionId(): string {
    return `q-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  },

  createPaperItemId(): string {
    return `item-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  },
};
