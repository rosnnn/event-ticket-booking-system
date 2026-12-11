import { DatabaseSync } from 'node:sqlite';

/**
 * Executes a synchronous callback inside an IMMEDIATE SQLite transaction,
 * rolling back automatically if an error is thrown.
 */
export function runInTransaction<T>(db: DatabaseSync, work: () => T): T {
  db.exec('BEGIN IMMEDIATE;');
  try {
    const result = work();
    db.exec('COMMIT;');
    return result;
  } catch (error) {
    try {
      db.exec('ROLLBACK;');
    } catch {
      // Ignore rollback errors if transaction already aborted
    }
    throw error;
  }
}

