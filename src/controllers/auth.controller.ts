import type { Response } from 'express';
import { TeacherModel } from '../models/Teacher.model.js';
import type { AuthenticatedRequest } from '../types/exam.types.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { signAuthToken } from '../utils/jwt.js';

export const registerTeacher = asyncHandler(async (req, res: Response) => {
  const { name, email, password, department, institution } = req.body as {
    name: string;
    email: string;
    password: string;
    department?: string;
    institution?: string;
  };

  const existing = await TeacherModel.findOne({ email }).lean();
  if (existing) {
    throw ApiError.conflict('An account with this email address already exists.', 'EMAIL_IN_USE');
  }

  const teacher = await TeacherModel.create({
    name,
    email,
    password,
    department: department ?? '',
    institution: institution ?? '',
  });

  const token = signAuthToken({
    id: teacher.id,
    email: teacher.email,
    role: teacher.role,
  });

  res.status(201).json({
    success: true,
    message: 'Teacher account registered successfully.',
    data: {
      token,
      user: teacher.toJSON(),
    },
  });
});

export const loginTeacher = asyncHandler(async (req, res: Response) => {
  const { email, password } = req.body as { email: string; password: string };

  const teacher = await TeacherModel.findOne({ email }).select('+password');
  if (!teacher) {
    throw ApiError.unauthorized('Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  const passwordMatches = await teacher.comparePassword(password);
  if (!passwordMatches) {
    throw ApiError.unauthorized('Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  const token = signAuthToken({
    id: teacher.id,
    email: teacher.email,
    role: teacher.role,
  });

  res.status(200).json({
    success: true,
    message: 'Login successful.',
    data: {
      token,
      user: teacher.toJSON(),
    },
  });
});

export const getCurrentTeacher = asyncHandler<AuthenticatedRequest>(async (req, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }

  const teacher = await TeacherModel.findById(req.user.id);
  if (!teacher) {
    throw ApiError.notFound('Teacher account not found.', 'ACCOUNT_NOT_FOUND');
  }

  res.status(200).json({
    success: true,
    data: {
      user: teacher.toJSON(),
    },
  });
});

export const updateCurrentTeacher = asyncHandler<AuthenticatedRequest>(async (req, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }

  const { name, department, institution } = req.body as {
    name?: string;
    department?: string;
    institution?: string;
  };

  const updateFields: Record<string, string> = {};
  if (name !== undefined) updateFields.name = name;
  if (department !== undefined) updateFields.department = department;
  if (institution !== undefined) updateFields.institution = institution;

  const teacher = await TeacherModel.findByIdAndUpdate(req.user.id, updateFields, {
    new: true,
    runValidators: true,
  });

  if (!teacher) {
    throw ApiError.notFound('Teacher account not found.', 'ACCOUNT_NOT_FOUND');
  }

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    data: {
      user: teacher.toJSON(),
    },
  });
});

export const changePassword = asyncHandler<AuthenticatedRequest>(async (req, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }

  const { currentPassword, newPassword } = req.body as {
    currentPassword: string;
    newPassword: string;
  };

  const teacher = await TeacherModel.findById(req.user.id).select('+password');
  if (!teacher) {
    throw ApiError.notFound('Teacher account not found.', 'ACCOUNT_NOT_FOUND');
  }

  const matches = await teacher.comparePassword(currentPassword);
  if (!matches) {
    throw ApiError.unauthorized('Current password is incorrect.', 'INVALID_CURRENT_PASSWORD');
  }

  teacher.password = newPassword;
  await teacher.save();

  const token = signAuthToken({
    id: teacher.id,
    email: teacher.email,
    role: teacher.role,
  });

  res.status(200).json({
    success: true,
    message: 'Password updated successfully.',
    data: { token },
  });
});
