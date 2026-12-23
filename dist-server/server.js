import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { attachErrorHandler, createExpressApp } from './src/app.js';
import { connectDatabase, disconnectDatabase } from './src/config/database.js';
import { env } from './src/config/env.js';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const startServer = async () => {
    const app = createExpressApp();
    if (!env.isProduction) {
        const { createServer: createViteServer } = await import('vite');
        const vite = await createViteServer({
            server: { middlewareMode: true },
            appType: 'spa',
        });
        app.use(vite.middlewares);
    }
    else {
        const distPath = path.resolve(__dirname, 'dist');
        if (fs.existsSync(distPath)) {
            app.use(express.static(distPath));
            app.get('*', (_req, res) => {
                res.sendFile(path.join(distPath, 'index.html'));
            });
        }
    }
    attachErrorHandler(app);
    // Connect to MongoDB without blocking HTTP boot so /api/health stays reachable even before MONGODB_URI is set.
    void connectDatabase();
    if (env.jwtSecretIsEphemeral) {
        console.warn('[Security] JWT_SECRET is not set; using an ephemeral runtime signing key. Set JWT_SECRET in your environment for persistent sessions across restarts.');
    }
    const server = app.listen(env.port, '0.0.0.0', () => {
        console.log(`[ExamCraft AI] Backend server listening on http://localhost:${env.port} (${env.nodeEnv})`);
    });
    const gracefulShutdown = async (signal) => {
        console.log(`[ExamCraft AI] Received ${signal}. Shutting down gracefully...`);
        server.close(async () => {
            await disconnectDatabase();
            process.exit(0);
        });
    };
    process.on('SIGINT', () => void gracefulShutdown('SIGINT'));
    process.on('SIGTERM', () => void gracefulShutdown('SIGTERM'));
};
startServer().catch((error) => {
    console.error('[ExamCraft AI] Fatal startup error:', error);
    process.exit(1);
});
