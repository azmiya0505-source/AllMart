import { MongoClient, type Db } from 'mongodb';
import {
  findUserByPhone,
  findUserByEmail,
  createUser,
  isDuplicateKeyError,
  ensureUserIndexes,
} from './users';
import { type User, type SafeUser, toSafeUser } from './types';

let client: MongoClient | null = null;
let dbPromise: Promise<Db> | null = null;

export function getDb(): Promise<Db> {
  if (dbPromise) {
    return dbPromise;
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not set');
  }

  const c = new MongoClient(uri);
  client = c;
  dbPromise = c.connect().then(() => {
    const database = c.db('allmart');
    return database;
  });

  return dbPromise;
}

export async function dbDisconnect(): Promise<void> {
  const c = client;
  if (c) {
    await c.close();
    client = null;
    dbPromise = null;
  }
}

export {
  findUserByPhone,
  findUserByEmail,
  createUser,
  isDuplicateKeyError,
  ensureUserIndexes,
  type User,
  type SafeUser,
  toSafeUser,
};

export const USERS_COLLECTION = 'users';

export type UserRole = 'user' | 'moderator' | 'admin' | 'super_admin';
export type AccountStatus = 'active' | 'restricted' | 'suspended' | 'banned' | 'deactivated';
