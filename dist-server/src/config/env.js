import crypto from 'node:crypto';
import dotenv from 'dotenv';
dotenv.config();
const isProduction = process.env.NODE_ENV === 'production';
// Read JWT_SECRET from environment; fall back to an ephemeral cryptographic key in memory
// so no hardcoded secret ever exists in source control.
const runtimeJwtSecret = process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length > 0
    ? process.env.JWT_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');
const parseCorsOrigins = () => {
    const configured = new Set();
    const rawCors = process.env.CORS_ORIGIN ?? '';
    for (const origin of rawCors.split(',')) {
        const trimmed = origin.trim().replace(/\/+$/, '');
        if (trimmed) {
            configured.add(trimmed);
        }
    }
    if (process.env.APP_URL) {
        configured.add(process.env.APP_URL.trim().replace(/\/+$/, ''));
    }
    if (!isProduction) {
        configured.add('http://localhost:3000');
        configured.add('http://localhost:5173');
        configured.add('http://127.0.0.1:3000');
        configured.add('http://127.0.0.1:5173');
    }
    return Array.from(configured);
};
export const env = {
    nodeEnv: process.env.NODE_ENV ?? 'development',
    isProduction,
    port: Number.parseInt(process.env.PORT ?? '3000', 10) || 3000,
    appUrl: process.env.APP_URL ?? 'http://localhost:3000',
    mongoUri: process.env.MONGODB_URI?.trim() ?? '',
    geminiApiKey: process.env.GEMINI_API_KEY?.trim() ?? '',
    geminiModel: process.env.GEMINI_MODEL?.trim() || 'gemini-helium',
    jwtSecret: runtimeJwtSecret,
    jwtSecretIsEphemeral: !process.env.JWT_SECRET || process.env.JWT_SECRET.trim().length === 0,
    jwtExpiresIn: process.env.JWT_EXPIRES_IN?.trim() || '7d',
    corsOrigins: parseCorsOrigins(),
};
