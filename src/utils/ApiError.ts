export class ApiError extends Error {
  public readonly statusCode: number;
  public readonly errorCode: string;
  public readonly details?: unknown;
  public readonly isOperational: boolean;

  constructor(
    statusCode: number,
    message: string,
    errorCode = 'API_ERROR',
    details?: unknown,
    isOperational = true
  ) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.details = details;
    this.isOperational = isOperational;
    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(message: string, details?: unknown, errorCode = 'BAD_REQUEST'): ApiError {
    return new ApiError(400, message, errorCode, details);
  }

  static unauthorized(message = 'Authentication required.', errorCode = 'UNAUTHORIZED'): ApiError {
    return new ApiError(401, message, errorCode);
  }

  static forbidden(message = 'You do not have permission to perform this action.', errorCode = 'FORBIDDEN'): ApiError {
    return new ApiError(403, message, errorCode);
  }

  static notFound(message = 'Resource not found.', errorCode = 'NOT_FOUND'): ApiError {
    return new ApiError(404, message, errorCode);
  }

  static conflict(message: string, errorCode = 'CONFLICT'): ApiError {
    return new ApiError(409, message, errorCode);
  }

  static serviceUnavailable(message: string, errorCode = 'SERVICE_UNAVAILABLE'): ApiError {
    return new ApiError(503, message, errorCode);
  }

  static internal(message = 'Internal server error.', errorCode = 'INTERNAL_ERROR'): ApiError {
    return new ApiError(500, message, errorCode, undefined, false);
  }
}
