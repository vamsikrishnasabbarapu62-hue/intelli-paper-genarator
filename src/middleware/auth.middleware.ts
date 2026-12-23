import type { NextFunction, Response } from 'express';
import { isDatabaseReady } from '../config/database.js';
import { TeacherModel } from '../models/Teacher.model.js';
import type { AuthenticatedRequest, TeacherRole } from '../types/exam.types.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { verifyAuthToken } from '../utils/jwt.js';

export const requireDatabase = (_req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
  if (!isDatabaseReady()) {
    next(
      ApiError.serviceUnavailable(
        'MongoDB is not connected. Please configure MONGODB_URI and ensure MongoDB is reachable.',
        'DATABASE_UNAVAILABLE'
      )
    );
    return;
  }
  next();
};

export const authenticate = asyncHandler<AuthenticatedRequest>(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw ApiError.unauthorized('Missing or invalid Authorization header. Expected Bearer token.');
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw ApiError.unauthorized('Authentication token is empty.');
  }

  let payload;
  try {
    payload = verifyAuthToken(token);
  } catch {
    throw ApiError.unauthorized('Invalid or expired authentication token.', 'INVALID_TOKEN');
  }

  if (isDatabaseReady()) {
    const teacher = await TeacherModel.findById(payload.sub).select('name email role department institution');
    if (!teacher) {
      throw ApiError.unauthorized('Account associated with this token no longer exists.', 'ACCOUNT_NOT_FOUND');
    }

    req.user = {
      id: teacher.id,
      name: teacher.name,
      email: teacher.email,
      role: teacher.role,
      department: teacher.department,
      institution: teacher.institution,
    };
  } else {
    throw ApiError.serviceUnavailable(
      'MongoDB is not connected. Please configure MONGODB_URI to verify authentication.',
      'DATABASE_UNAVAILABLE'
    );
  }

  next();
});

export const authorizeRoles =
  (...allowedRoles: TeacherRole[]) =>
  (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(ApiError.unauthorized());
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      next(ApiError.forbidden('Insufficient permissions for this resource.'));
      return;
    }
    next();
  };
