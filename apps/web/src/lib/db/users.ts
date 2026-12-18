import { type Db } from 'mongodb';
import { type User } from './types';

export async function ensureUserIndexes(db: Db): Promise<void> {
  const collection = db.collection('users');
  await collection.createIndex(
    { phone: 1 },
    { unique: true, partialFilterExpression: { phone: { $exists: true } } },
  );
  await collection.createIndex(
    { email: 1 },
    { unique: true, partialFilterExpression: { email: { $exists: true } } },
  );
}

export async function findUserByPhone(db: Db, phone: string): Promise<User | null> {
  return (await db.collection('users').findOne({ phone })) as unknown as User;
}

export async function findUserByEmail(db: Db, email: string): Promise<User | null> {
  return (await db.collection('users').findOne({ email })) as unknown as User;
}

export async function createUser(db: Db, input: {
  displayName: string;
  phone: string;
  email?: string;
  passwordHash: string;
}): Promise<User> {
  const now = new Date();
  const user: User = {
    displayName: input.displayName,
    phone: input.phone,
    email: input.email ?? undefined,
    passwordHash: input.passwordHash,
    emailVerifiedAt: undefined,
    phoneVerifiedAt: now,
    role: 'user',
    accountStatus: 'active',
    createdAt: now,
    updatedAt: now,
  };

  const insertDoc = {
    _id: undefined as unknown,
    displayName: user.displayName,
    phone: user.phone,
    email: user.email,
    passwordHash: user.passwordHash,
    emailVerifiedAt: user.emailVerifiedAt,
    phoneVerifiedAt: user.phoneVerifiedAt,
    role: user.role,
    accountStatus: user.accountStatus,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  } as unknown as { [key: string]: unknown };

  const result = await db.collection('users').insertOne(insertDoc as never);
  user._id = result.insertedId as unknown;
  return user;
}

export function isDuplicateKeyError(error: unknown): boolean {
  if (error && typeof error === 'object' && 'code' in error) {
    return (error as { code: number }).code === 11000;
  }
  return false;
}
