import mongoose, { Schema } from 'mongoose';
import { DifficultyLevel, PaperStatus, QuestionType, } from '../types/exam.types.js';
const UnitDetailSchema = new Schema({
    unitNumber: { type: Number, required: true, min: 1, max: 50 },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    topics: { type: [String], default: [] },
    targetMarks: { type: Number, min: 0, max: 500 },
    weightage: { type: Number, min: 0, max: 100 },
}, { _id: false });
const EmbeddedQuestionSchema = new Schema({
    id: { type: String, trim: true },
    text: { type: String, required: true, trim: true, maxlength: 3000 },
    type: { type: String, enum: Object.values(QuestionType), required: true },
    difficulty: { type: String, enum: Object.values(DifficultyLevel), required: true },
    marks: { type: Number, required: true, min: 0.5, max: 100 },
    unitNumber: { type: Number, required: true, min: 1, max: 50 },
    unitTitle: { type: String, trim: true, maxlength: 200, default: '' },
    topic: { type: String, required: true, trim: true, maxlength: 200 },
    options: { type: [String], default: [] },
    answer: { type: String, required: true, trim: true, maxlength: 5000 },
    explanation: { type: String, trim: true, maxlength: 3000, default: '' },
    bloomLevel: { type: String, trim: true, maxlength: 60, default: '' },
    tags: { type: [String], default: [] },
}, { _id: true });
const QuestionPaperSchema = new Schema({
    ownerId: {
        type: Schema.Types.ObjectId,
        ref: 'Teacher',
        required: true,
        index: true,
    },
    examTitle: {
        type: String,
        required: [true, 'Exam title is required'],
        trim: true,
        maxlength: [200, 'Exam title cannot exceed 200 characters'],
    },
    courseCode: {
        type: String,
        trim: true,
        maxlength: [40, 'Course code cannot exceed 40 characters'],
        default: '',
    },
    subject: {
        type: String,
        required: [true, 'Subject is required'],
        trim: true,
        maxlength: [160, 'Subject cannot exceed 160 characters'],
        index: true,
    },
    syllabus: {
        type: String,
        default: '',
        trim: true,
        maxlength: [15000, 'Syllabus cannot exceed 15000 characters'],
    },
    topics: {
        type: [String],
        default: [],
    },
    units: {
        type: [UnitDetailSchema],
        default: [],
    },
    totalMarks: {
        type: Number,
        required: [true, 'Total marks is required'],
        min: [1, 'Total marks must be at least 1'],
        max: [500, 'Total marks cannot exceed 500'],
    },
    durationMinutes: {
        type: Number,
        required: [true, 'Exam duration is required'],
        min: [10, 'Duration must be at least 10 minutes'],
        max: [480, 'Duration cannot exceed 480 minutes'],
    },
    difficulty: {
        type: String,
        enum: Object.values(DifficultyLevel),
        required: [true, 'Difficulty level is required'],
        index: true,
    },
    difficultyDistribution: {
        type: Schema.Types.Mixed,
        default: undefined,
    },
    questionTypes: {
        type: [String],
        enum: Object.values(QuestionType),
        required: true,
        default: [QuestionType.MCQ, QuestionType.SHORT_ANSWER, QuestionType.LONG_ANSWER],
    },
    instructions: {
        type: [String],
        default: [],
    },
    questions: {
        type: [EmbeddedQuestionSchema],
        default: [],
    },
    includeAnswerKey: {
        type: Boolean,
        default: true,
    },
    status: {
        type: String,
        enum: Object.values(PaperStatus),
        default: PaperStatus.DRAFT,
        index: true,
    },
    validationSummary: {
        type: Schema.Types.Mixed,
        default: undefined,
    },
    generatedByModel: {
        type: String,
        trim: true,
        default: '',
    },
}, {
    timestamps: true,
    toJSON: {
        transform(_doc, ret) {
            ret.id = String(ret._id);
            ret.ownerId = String(ret.ownerId);
            delete ret._id;
            delete ret.__v;
            return ret;
        },
    },
});
QuestionPaperSchema.index({ ownerId: 1, createdAt: -1 });
QuestionPaperSchema.index({ ownerId: 1, subject: 1, status: 1 });
export const QuestionPaperModel = mongoose.models.QuestionPaper ||
    mongoose.model('QuestionPaper', QuestionPaperSchema);
