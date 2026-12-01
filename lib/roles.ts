/** Every role that can exist on a better-auth user document. */
export const USER_ROLES = ["customer", "waiter", "manager", "owner", "admin"] as const;

export type UserRole = (typeof USER_ROLES)[number];

export function isUserRole(value: unknown): value is UserRole {
  return typeof value === "string" && (USER_ROLES as readonly string[]).includes(value);
}

export function hasAdminAccess(role?: string | null) {
  return role === "admin";
}
