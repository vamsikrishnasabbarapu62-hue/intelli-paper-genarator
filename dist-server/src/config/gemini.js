import { GoogleGenAI } from '@google/genai';
import { env } from './env.js';
let cachedClient = null;
let cachedApiKey = '';
export const getGeminiClient = () => {
    const apiKey = process.env.GEMINI_API_KEY?.trim() || env.geminiApiKey;
    if (!apiKey) {
        throw new Error('GEMINI_API_KEY is not configured on the server.');
    }
    if (!cachedClient || cachedApiKey !== apiKey) {
        cachedClient = new GoogleGenAI({
            apiKey,
            httpOptions: {
                headers: {
                    'User-Agent': 'aistudio-build',
                },
            },
        });
        cachedApiKey = apiKey;
    }
    return cachedClient;
};
export const isGeminiConfigured = () => Boolean(process.env.GEMINI_API_KEY?.trim() || env.geminiApiKey);
