import type { PageResponse } from "@/lib/api/types";
export type PlatformUserStatus = "ACTIVE" | "SUSPENDED" | "DISABLED" | "BANNED";
export type PlatformUser = { id: string; avatarUrl?: string | null; displayName?: string | null; username?: string | null; email?: string | null; phone?: string | null; roles: string[]; region?: string | null; status: PlatformUserStatus; createdAt: string; lastLoginAt?: string | null };
/** Fiche détaillée, déjà normalisée (voir features/users/lib/platform-user-detail.ts). Champs absents = undefined. */
export type PlatformUserDetail = {
  user: {
    id: string;
    displayName?: string;
    email?: string;
    phone?: string;
    avatarUrl?: string;
    status?: string;
    roles: string[];
    regionId?: string;
    createdAt?: string;
    lastLoginAt?: string;
  };
  activeSessionCount?: number;
  partnerAccountStatus?: string;
  trustScore?: number;
  reportCount?: number;
  bookingCount?: number;
};
export type PlatformUserQuery = { page: number; size: number; search?: string; status?: string; role?: string; region?: string; createdFrom?: string; createdTo?: string; lastLoginFrom?: string; lastLoginTo?: string; sort?: string };
export type PlatformUserPage = PageResponse<PlatformUser>;
export type UpdatePlatformUserStatus = { status: PlatformUserStatus; reason: string };
export type UpdatePlatformUserRoles = { roles: string[]; reason: string };
