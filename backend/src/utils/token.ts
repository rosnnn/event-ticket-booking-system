import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';
import { UnauthorizedError } from '../errors/AppError';
import { AuthPayload } from '../models/types';

export function signAccessToken(payload: AuthPayload): string {
  const options: SignOptions = {
    expiresIn: env.jwtExpiresIn as SignOptions['expiresIn']
  };
  return jwt.sign(payload, env.jwtSecret, options);
}

export function verifyAccessToken(token: string): AuthPayload {
  try {
    const decoded = jwt.verify(token, env.jwtSecret) as AuthPayload;
    if (!decoded || typeof decoded.userId !== 'number' || !decoded.role) {
      throw new UnauthorizedError('Invalid authentication token.');
    }
    return decoded;
  } catch {
    throw new UnauthorizedError('Invalid or expired authentication token.');
  }
}

