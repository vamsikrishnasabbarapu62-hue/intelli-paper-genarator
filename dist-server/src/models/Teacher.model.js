import bcrypt from 'bcryptjs';
import mongoose, { Schema } from 'mongoose';
import { TeacherRole } from '../types/exam.types.js';
const TeacherSchema = new Schema({
    name: {
        type: String,
        required: [true, 'Teacher name is required'],
        trim: true,
        minlength: [2, 'Name must be at least 2 characters'],
        maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
        type: String,
        required: [true, 'Email address is required'],
        unique: true,
        lowercase: true,
        trim: true,
        maxlength: [160, 'Email cannot exceed 160 characters'],
        match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address'],
        index: true,
    },
    password: {
        type: String,
        required: [true, 'Password is required'],
        minlength: [8, 'Password must be at least 8 characters'],
        select: false,
    },
    role: {
        type: String,
        enum: Object.values(TeacherRole),
        default: TeacherRole.TEACHER,
        immutable: true,
    },
    department: {
        type: String,
        trim: true,
        maxlength: [120, 'Department cannot exceed 120 characters'],
        default: '',
    },
    institution: {
        type: String,
        trim: true,
        maxlength: [160, 'Institution cannot exceed 160 characters'],
        default: '',
    },
}, {
    timestamps: true,
    toJSON: {
        transform(_doc, ret) {
            ret.id = String(ret._id);
            delete ret._id;
            delete ret.__v;
            delete ret.password;
            return ret;
        },
    },
});
TeacherSchema.pre('save', async function hashPassword() {
    if (!this.isModified('password')) {
        return;
    }
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
});
TeacherSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password);
};
export const TeacherModel = mongoose.models.Teacher ||
    mongoose.model('Teacher', TeacherSchema);
