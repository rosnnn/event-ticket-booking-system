import { DatabaseSync } from 'node:sqlite';
import { User, UserRole } from '../models/types';

export interface CreateUserInput {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
}

export interface IUserRepository {
  findByEmail(email: string): User | null;
  findById(id: number): User | null;
  create(input: CreateUserInput): User;
}

/**
 * SQLite-backed repository for user persistence.
 */
export class UserRepository implements IUserRepository {
  constructor(private readonly db: DatabaseSync) {}

  findByEmail(email: string): User | null {
    const row = this.db
      .prepare('SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = ?')
      .get(email);
    return row ? this.mapRow(row) : null;
  }

  findById(id: number): User | null {
    const row = this.db
      .prepare('SELECT id, name, email, password_hash, role, created_at FROM users WHERE id = ?')
      .get(id);
    return row ? this.mapRow(row) : null;
  }

  create(input: CreateUserInput): User {
    const createdAt = new Date().toISOString();
    const result = this.db
      .prepare(
        `INSERT INTO users (name, email, password_hash, role, created_at)
         VALUES (?, ?, ?, ?, ?)`
      )
      .run(input.name, input.email, input.passwordHash, input.role, createdAt);

    const insertedId = Number(result.lastInsertRowid);
    const created = this.findById(insertedId);
    if (!created) {
      throw new Error('Failed to load newly created user.');
    }
    return created;
  }

  private mapRow(row: Record<string, unknown>): User {
    return {
      id: Number(row.id),
      name: String(row.name),
      email: String(row.email),
      passwordHash: String(row.password_hash),
      role: row.role as UserRole,
      createdAt: String(row.created_at)
    };
  }
}

