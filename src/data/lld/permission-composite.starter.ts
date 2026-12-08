/** "resource:action", for example "invoices:read". "invoices:*" means every action on invoices. */
export type Permission = `${string}:${string}`;

/** What a single permission and a group of them both answer. */
export interface PermissionNode {
  readonly name: string;
  // Add the methods every node needs, so callers never ask which kind they hold.
}

export interface User {
  readonly id: string;
  readonly groups: readonly PermissionNode[];
}

// ---- Your code ----
// export class Grant implements PermissionNode { … }   one permission (a leaf)
// export class Group implements PermissionNode { … }   permissions and other groups (a composite)
// export function can(user: User, permission: Permission): boolean { … }
