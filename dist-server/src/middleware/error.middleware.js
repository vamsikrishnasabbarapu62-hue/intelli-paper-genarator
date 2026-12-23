import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
export const notFoundHandler = (req, _res, next) => {
    next(ApiError.notFound(`Route ${req.method} ${req.originalUrl} not found.`, 'ROUTE_NOT_FOUND'));
};
export const errorHandler = (err, _req, res, _next) => {
    if (err instanceof ApiError) {
        res.status(err.statusCode).json({
            success: false,
            message: err.message,
            errorCode: err.errorCode,
            ...(err.details !== undefined ? { details: err.details } : {}),
        });
        return;
    }
    if (err instanceof SyntaxError && 'status' in err && err.status === 400) {
        res.status(400).json({
            success: false,
            message: 'Malformed JSON in request body.',
            errorCode: 'INVALID_JSON',
        });
        return;
    }
    if (err instanceof mongoose.Error.ValidationError) {
        const details = Object.values(err.errors).map((e) => ({
            field: e.path,
            message: e.message,
        }));
        res.status(400).json({
            success: false,
            message: 'Database validation failed.',
            errorCode: 'DB_VALIDATION_ERROR',
            details,
        });
        return;
    }
    if (err instanceof mongoose.Error.CastError) {
        res.status(400).json({
            success: false,
            message: `Invalid value provided for field '${err.path}'.`,
            errorCode: 'INVALID_CAST',
        });
        return;
    }
    if (typeof err === 'object' && err !== null && 'code' in err && err.code === 11000) {
        res.status(409).json({
            success: false,
            message: 'A record with that unique value already exists.',
            errorCode: 'DUPLICATE_KEY',
        });
        return;
    }
    const errorObj = err instanceof Error ? err : new Error('Unexpected error');
    console.error('[ErrorHandler]', errorObj.message);
    res.status(500).json({
        success: false,
        message: env.isProduction ? 'An unexpected server error occurred.' : errorObj.message,
        errorCode: 'INTERNAL_SERVER_ERROR',
    });
};
