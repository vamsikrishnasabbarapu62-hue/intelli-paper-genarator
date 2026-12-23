export class ApiError extends Error {
    statusCode;
    errorCode;
    details;
    isOperational;
    constructor(statusCode, message, errorCode = 'API_ERROR', details, isOperational = true) {
        super(message);
        this.name = 'ApiError';
        this.statusCode = statusCode;
        this.errorCode = errorCode;
        this.details = details;
        this.isOperational = isOperational;
        Error.captureStackTrace(this, this.constructor);
    }
    static badRequest(message, details, errorCode = 'BAD_REQUEST') {
        return new ApiError(400, message, errorCode, details);
    }
    static unauthorized(message = 'Authentication required.', errorCode = 'UNAUTHORIZED') {
        return new ApiError(401, message, errorCode);
    }
    static forbidden(message = 'You do not have permission to perform this action.', errorCode = 'FORBIDDEN') {
        return new ApiError(403, message, errorCode);
    }
    static notFound(message = 'Resource not found.', errorCode = 'NOT_FOUND') {
        return new ApiError(404, message, errorCode);
    }
    static conflict(message, errorCode = 'CONFLICT') {
        return new ApiError(409, message, errorCode);
    }
    static serviceUnavailable(message, errorCode = 'SERVICE_UNAVAILABLE') {
        return new ApiError(503, message, errorCode);
    }
    static internal(message = 'Internal server error.', errorCode = 'INTERNAL_ERROR') {
        return new ApiError(500, message, errorCode, undefined, false);
    }
}
