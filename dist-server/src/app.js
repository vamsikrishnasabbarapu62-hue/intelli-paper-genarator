import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/error.middleware.js';
import apiRouter from './routes/index.js';
import { ApiError } from './utils/ApiError.js';
export const createExpressApp = () => {
    const app = express();
    app.set('trust proxy', 1);
    app.use(helmet({
        crossOriginResourcePolicy: { policy: 'cross-origin' },
        contentSecurityPolicy: false,
        crossOriginEmbedderPolicy: false,
    }));
    const corsOptions = {
        origin(origin, callback) {
            // Allow non-browser clients (curl, Postman, server-to-server) with no Origin header
            if (!origin) {
                callback(null, true);
                return;
            }
            const normalizedOrigin = origin.replace(/\/+$/, '');
            if (env.corsOrigins.includes(normalizedOrigin)) {
                callback(null, true);
                return;
            }
            callback(ApiError.forbidden(`Origin ${origin} is not allowed by CORS policy.`, 'CORS_ORIGIN_DENIED'));
        },
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization'],
    };
    app.use('/api', cors(corsOptions));
    app.use(express.json({ limit: '1mb' }));
    app.use(express.urlencoded({ extended: false, limit: '1mb' }));
    const globalApiLimiter = rateLimit({
        windowMs: 15 * 60 * 1000,
        max: 300,
        standardHeaders: true,
        legacyHeaders: false,
        message: {
            success: false,
            message: 'Too many requests from this IP. Please try again later.',
            errorCode: 'RATE_LIMITED',
        },
    });
    app.use('/api', globalApiLimiter);
    app.use('/api', apiRouter);
    app.use('/api', notFoundHandler);
    return app;
};
export const attachErrorHandler = (app) => {
    app.use(errorHandler);
};
