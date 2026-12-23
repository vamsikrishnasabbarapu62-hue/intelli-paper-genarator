import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
export const signAuthToken = (user) => {
    const payload = {
        sub: user.id,
        email: user.email,
        role: user.role,
    };
    const options = {
        algorithm: 'HS256',
        expiresIn: env.jwtExpiresIn,
        issuer: 'examcraft-ai',
    };
    return jwt.sign(payload, env.jwtSecret, options);
};
export const verifyAuthToken = (token) => {
    const decoded = jwt.verify(token, env.jwtSecret, {
        algorithms: ['HS256'],
        issuer: 'examcraft-ai',
    });
    if (typeof decoded === 'string' || !decoded.sub || typeof decoded.email !== 'string') {
        throw new Error('Invalid token payload');
    }
    return decoded;
};
