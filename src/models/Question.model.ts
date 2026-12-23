import mongoose, { type Document, Schema, Types } from 'mongoose';
import { DifficultyLevel, QuestionType } from '../types/exam.types.js';

export interface IQuestionDocument extends Document {
  ownerId: Types.ObjectId;
  subject: string;
  courseCode?: string;
  unitNumber: number;
  unitTitle?: string;
  topic: string;
  text: string;
  type: QuestionType;
  difficulty: DifficultyLevel;
  marks: number;
  options: string[];
  answer: string;
  explanation?: string;
  bloomLevel?: string;
  tags: string[];
  source: 'generated' | 'manual';
  createdAt: Date;
  updatedAt: Date;
}

const QuestionSchema = new Schema<IQuestionDocument>(
  {
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: 'Teacher',
      required: true,
      index: true,
    },
    subject: {
      type: String,
      required: [true, 'Subject is required'],
      trim: true,
      maxlength: [160, 'Subject cannot exceed 160 characters'],
      index: true,
    },
    courseCode: {
      type: String,
      trim: true,
      maxlength: [40, 'Course code cannot exceed 40 characters'],
      default: '',
    },
    unitNumber: {
      type: Number,
      required: [true, 'Unit number is required'],
      min: [1, 'Unit number must be at least 1'],
      max: [50, 'Unit number cannot exceed 50'],
      index: true,
    },
    unitTitle: {
      type: String,
      trim: true,
      maxlength: [200, 'Unit title cannot exceed 200 characters'],
      default: '',
    },
    topic: {
      type: String,
      required: [true, 'Topic is required'],
      trim: true,
      maxlength: [200, 'Topic cannot exceed 200 characters'],
      index: true,
    },
    text: {
      type: String,
      required: [true, 'Question text is required'],
      trim: true,
      minlength: [5, 'Question text must be at least 5 characters'],
      maxlength: [3000, 'Question text cannot exceed 3000 characters'],
    },
    type: {
      type: String,
      enum: Object.values(QuestionType),
      required: [true, 'Question type is required'],
      index: true,
    },
    difficulty: {
      type: String,
      enum: Object.values(DifficultyLevel),
      required: [true, 'Difficulty level is required'],
      index: true,
    },
    marks: {
      type: Number,
      required: [true, 'Marks value is required'],
      min: [0.5, 'Marks must be greater than 0'],
      max: [100, 'Marks cannot exceed 100 per question'],
    },
    options: {
      type: [String],
      default: [],
      validate: {
        validator(options: string[]) {
          const doc = this as unknown as { type?: QuestionType };
          if (doc.type === QuestionType.MCQ) {
            return Array.isArray(options) && options.length >= 2 && options.length <= 6;
          }
          return true;
        },
        message: 'MCQ questions must include between 2 and 6 options',
      },
    },
    answer: {
      type: String,
      required: [true, 'Answer or marking key is required'],
      trim: true,
      maxlength: [5000, 'Answer cannot exceed 5000 characters'],
    },
    explanation: {
      type: String,
      trim: true,
      maxlength: [3000, 'Explanation cannot exceed 3000 characters'],
      default: '',
    },
    bloomLevel: {
      type: String,
      trim: true,
      maxlength: [60, 'Bloom level cannot exceed 60 characters'],
      default: '',
    },
    tags: {
      type: [String],
      default: [],
    },
    source: {
      type: String,
      enum: ['generated', 'manual'],
      default: 'generated',
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        ret.id = String(ret._id);
        ret.ownerId = String(ret.ownerId);
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

QuestionSchema.index({ ownerId: 1, subject: 1, difficulty: 1, type: 1 });
QuestionSchema.index({ ownerId: 1, createdAt: -1 });
QuestionSchema.index({ text: 'text', topic: 'text', subject: 'text' });

export const QuestionModel =
  (mongoose.models.Question as mongoose.Model<IQuestionDocument>) ||
  mongoose.model<IQuestionDocument>('Question', QuestionSchema);
