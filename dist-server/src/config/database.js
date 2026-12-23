import mongoose from 'mongoose';
import { env } from './env.js';
mongoose.set('strictQuery', true);
mongoose.set('sanitizeFilter', true);
let isConnected = false;
export const getDatabaseStatus = () => {
    if (!env.mongoUri) {
        return 'unconfigured';
    }
    switch (mongoose.connection.readyState) {
        case 1:
            return 'connected';
        case 2:
            return 'connecting';
        default:
            return 'disconnected';
    }
};
export const isDatabaseReady = () => mongoose.connection.readyState === 1;
export const connectDatabase = async () => {
    if (!env.mongoUri) {
        console.warn('[Database] MONGODB_URI is not configured. Database-backed routes will return 503 until configured.');
        return false;
    }
    if (isConnected && mongoose.connection.readyState === 1) {
        return true;
    }
    mongoose.connection.on('connected', () => {
        isConnected = true;
        console.log('[Database] MongoDB connected successfully.');
    });
    mongoose.connection.on('disconnected', () => {
        isConnected = false;
        console.warn('[Database] MongoDB disconnected.');
    });
    mongoose.connection.on('error', (error) => {
        isConnected = false;
        console.error('[Database] MongoDB connection error:', error.message);
    });
    try {
        await mongoose.connect(env.mongoUri, {
            serverSelectionTimeoutMS: 8000,
            maxPoolSize: 10,
            minPoolSize: 1,
        });
        isConnected = true;
        return true;
    }
    catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown connection error';
        console.error(`[Database] Failed to connect to MongoDB: ${message}`);
        return false;
    }
};
export const disconnectDatabase = async () => {
    if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
        isConnected = false;
    }
};
