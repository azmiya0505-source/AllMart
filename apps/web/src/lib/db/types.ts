export type UserRole = 'user' | 'moderator' | 'admin' | 'super_admin';
export type AccountStatus = 'active' | 'restricted' | 'suspended' | 'banned' | 'deactivated';

export interface User {
  _id?: unknown;
  displayName: string;
  email: string | undefined;
  phone: string | undefined;
  passwordHash: string | undefined;
  emailVerifiedAt: Date | undefined;
  phoneVerifiedAt: Date | undefined;
  role: UserRole;
  accountStatus: AccountStatus;
  createdAt: Date;
  updatedAt: Date;
}

export type SafeUser = {
  id: string;
  displayName: string;
  email: string | undefined;
  phone: string | undefined;
  phoneVerifiedAt: Date | undefined;
  role: UserRole;
  accountStatus: AccountStatus;
  createdAt: Date;
};

export function toSafeUser(user: User): SafeUser {
  return {
    id: String(user._id),
    displayName: user.displayName,
    email: user.email,
    phone: user.phone,
    phoneVerifiedAt: user.phoneVerifiedAt,
    role: user.role,
    accountStatus: user.accountStatus,
    createdAt: user.createdAt,
  };
}
