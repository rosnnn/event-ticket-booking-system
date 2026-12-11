import { ValidationError } from '../errors/AppError';

export function requireNonEmptyString(value: unknown, field: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new ValidationError(`${field} is required and must be a non-empty string.`);
  }
  return value.trim();
}

export function parseIsoDateTime(value: unknown, field: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new ValidationError(`${field} must be a valid ISO date-time string.`);
  }
  const timestamp = Date.parse(value);
  if (Number.isNaN(timestamp)) {
    throw new ValidationError(`${field} must be a valid date-time.`);
  }
  return new Date(timestamp).toISOString();
}

export function parseNonNegativeNumber(value: unknown, field: string): number {
  if (typeof value !== 'number' || Number.isNaN(value) || value < 0) {
    throw new ValidationError(`${field} must be a non-negative number.`);
  }
  return value;
}

export function parseWholeNumber(value: unknown, field: string, min = 0): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min) {
    throw new ValidationError(`${field} must be a whole number of at least ${min}.`);
  }
  return value;
}

export function parsePositiveId(rawId: string | string[], entityName = 'resource'): number {
  const str = Array.isArray(rawId) ? rawId[0] : rawId;
  const id = Number(str);
  if (!Number.isInteger(id) || id < 1) {
    throw new ValidationError(`Invalid ${entityName} ID.`);
  }
  return id;
}

