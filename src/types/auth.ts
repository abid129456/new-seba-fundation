export type AccountRole = "USER" | "VOLUNTEER" | "MODERATOR" | "ADMIN" | "SUPER_ADMIN";
export type StoredAccountRole = AccountRole | "STAFF";
export type AccountStatus = "ACTIVE" | "INACTIVE" | "SUSPENDED";

export type AccountUser = {
  id: string;
  email: string;
  name: string;
  role: AccountRole;
  status: AccountStatus;
  isActive: boolean;
  createdAt: string | Date;
  updatedAt: string | Date;
  lastLoginAt: string | Date | null;
};
