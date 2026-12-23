import { ApiError } from '../utils/ApiError.js';
import { isValidObjectId } from '../utils/sanitize.js';
export const validateBody = (schema) => (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
        next(ApiError.badRequest('Request body validation failed.', formatZodErrors(result.error), 'VALIDATION_ERROR'));
        return;
    }
    req.body = result.data;
    next();
};
export const validateQuery = (schema) => (req, _res, next) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
        next(ApiError.badRequest('Query parameter validation failed.', formatZodErrors(result.error), 'VALIDATION_ERROR'));
        return;
    }
    req.query = result.data;
    next();
};
export const validateObjectIdParam = (paramName = 'id') => (req, _res, next) => {
    const rawId = req.params[paramName];
    if (typeof rawId !== 'string' || !isValidObjectId(rawId)) {
        next(ApiError.badRequest(`Invalid ${paramName} identifier format.`, undefined, 'INVALID_ID'));
        return;
    }
    next();
};
const formatZodErrors = (error) => error.issues.map((issue) => ({
    field: issue.path.join('.') || 'root',
    message: issue.message,
}));
