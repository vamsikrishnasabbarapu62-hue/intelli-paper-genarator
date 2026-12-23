import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../config/env.js';
import type { JwtTokenPayload, TeacherRole } from '../types/exam.types.js';

export const signAuthToken = (user: { id: string; email: string; role: TeacherRole }): string => {
  const payload: JwtTokenPayload = {
    sub: user.id,
    email: user.email,
    role: user.role,
  };

  const options: SignOptions = {
    algorithm: 'HS256',
    expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'],
    issuer: 'examcraft-ai',
  };

  return jwt.sign(payload, env.jwtSecret, options);
};

export const verifyAuthToken = (token: string): JwtTokenPayload => {
  const decoded = jwt.verify(token, env.jwtSecret, {
    algorithms: ['HS256'],
    issuer: 'examcraft-ai',
  });

  if (typeof decoded === 'string' || !decoded.sub || typeof decoded.email !== 'string') {
    throw new Error('Invalid token payload');
  }

  return decoded as unknown as JwtTokenPayload;
};
