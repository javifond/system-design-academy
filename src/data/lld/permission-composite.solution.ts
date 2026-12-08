/** "resource:action", for example "invoices:read". "invoices:*" means every action on invoices. */
export type Permission = `${string}:${string}`;

/** What a single permission and a group of them both answer. */
export interface PermissionNode {
  readonly name: string;
  /** Does this node grant `permission`, directly or through anything below it? */
  grants(permission: Permission): boolean;
  /** Everything this node grants, each once. */
  permissions(): ReadonlySet<Permission>;
  /** Is `node` this node, or anywhere below it? Used to refuse cycles. */
  contains(node: PermissionNode): boolean;
}

export interface User {
  readonly id: string;
  readonly groups: readonly PermissionNode[];
}

// ---- Reference solution ----

/** Leaf: one permission. Wildcard matching lives here, so groups never need to know about it. */
export class Grant implements PermissionNode {
  constructor(readonly permission: Permission) {}

  get name(): string {
    return this.permission;
  }

  grants(permission: Permission): boolean {
    if (this.permission === permission) return true;
    if (!this.permission.endsWith(':*')) return false;
    return permission.startsWith(this.permission.slice(0, -1)); // "invoices:*" → "invoices:"
  }

  permissions(): ReadonlySet<Permission> {
    return new Set([this.permission]);
  }

  contains(node: PermissionNode): boolean {
    return node === this;
  }
}

/** Composite: grants whatever any child grants, to any depth. */
export class Group implements PermissionNode {
  readonly #children: PermissionNode[] = [];

  constructor(
    readonly name: string,
    children: readonly PermissionNode[] = [],
  ) {
    for (const child of children) this.add(child);
  }

  /** Refuses a child that already contains this group: that would be a cycle. A shared subgroup is fine. */
  add(child: PermissionNode): this {
    if (child.contains(this)) {
      throw new Error(`Adding "${child.name}" to "${this.name}" would create a cycle`);
    }
    if (!this.#children.includes(child)) this.#children.push(child);
    return this;
  }

  remove(child: PermissionNode): this {
    const index = this.#children.indexOf(child);
    if (index !== -1) this.#children.splice(index, 1);
    return this;
  }

  grants(permission: Permission): boolean {
    return this.#children.some((child) => child.grants(permission));
  }

  permissions(): ReadonlySet<Permission> {
    const all = new Set<Permission>();
    for (const child of this.#children)
      for (const permission of child.permissions()) all.add(permission);
    return all;
  }

  contains(node: PermissionNode): boolean {
    return node === this || this.#children.some((child) => child.contains(node));
  }
}

/** The caller's whole job: ask each of the user's nodes. It never checks which kind it holds. */
export function can(user: User, permission: Permission): boolean {
  return user.groups.some((node) => node.grants(permission));
}
