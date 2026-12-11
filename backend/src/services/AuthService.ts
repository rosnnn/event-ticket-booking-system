import { ConflictError, UnauthorizedError, ValidationError } from '../errors/AppError';
import { PublicUser, User } from '../models/types';
import { IUserRepository } from '../repositories/UserRepository';
import { hashPassword, verifyPassword } from '../utils/password';
import { signAccessToken } from '../utils/token';

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  user: PublicUser;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Handles user registration, login verification, and JWT token issuance.
 */
export class AuthService {
  constructor(private readonly userRepository: IUserRepository) {}

  async register(input: RegisterRequest): Promise<AuthResponse> {
    const name = typeof input.name === 'string' ? input.name.trim() : '';
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    const password = typeof input.password === 'string' ? input.password : '';

    if (!name) {
      throw new ValidationError('Name is required.');
    }
    if (!EMAIL_REGEX.test(email)) {
      throw new ValidationError('A valid email address is required.');
    }
    if (password.length < 6) {
      throw new ValidationError('Password must be at least 6 characters long.');
    }

    const existing = this.userRepository.findByEmail(email);
    if (existing) {
      throw new ConflictError('An account with this email already exists.');
    }

    const passwordHash = await hashPassword(password);
    // Always register public sign-ups with standard 'user' role to prevent privilege escalation.
    const user = this.userRepository.create({
      name,
      email,
      passwordHash,
      role: 'user'
    });

    return {
      token: this.signToken(user),
      user: this.toPublicUser(user)
    };
  }

  async login(input: LoginRequest): Promise<AuthResponse> {
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    const password = typeof input.password === 'string' ? input.password : '';

    if (!email || !password) {
      throw new ValidationError('Email and password are required.');
    }

    const user = this.userRepository.findByEmail(email);
    if (!user) {
      throw new UnauthorizedError('Invalid email or password.');
    }

    const isMatch = await verifyPassword(password, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedError('Invalid email or password.');
    }

    return {
      token: this.signToken(user),
      user: this.toPublicUser(user)
    };
  }

  private signToken(user: User): string {
    return signAccessToken({
      userId: user.id,
      email: user.email,
      role: user.role
    });
  }

  private toPublicUser(user: User): PublicUser {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt
    };
  }
}
