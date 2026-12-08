import { describe, expect, test } from 'vitest';
import { Grant, Group, can, type PermissionNode, type User } from './permission-composite.solution';
import type { PermissionNode as StarterNode } from './permission-composite.starter';

const sorted = (node: PermissionNode): string[] => [...node.permissions()].sort();

describe('Grant (leaf)', () => {
  test('grants exactly its own permission', () => {
    const read = new Grant('invoices:read');
    expect(read.grants('invoices:read')).toBe(true);
    expect(read.grants('invoices:write')).toBe(false);
    expect(sorted(read)).toEqual(['invoices:read']);
  });

  test('a wildcard grants every action on its resource and nothing else', () => {
    const all = new Grant('invoices:*');
    expect(all.grants('invoices:read')).toBe(true);
    expect(all.grants('invoices:delete')).toBe(true);
    expect(all.grants('refunds:read')).toBe(false);
    expect(all.grants('invoicesx:read')).toBe(false);
  });
});

describe('Group (composite)', () => {
  test('grants what any child grants, at any depth', () => {
    const viewer = new Group('Viewer', [new Grant('invoices:read'), new Grant('reports:read')]);
    const accounts = new Group('Accounts', [new Grant('refunds:create'), viewer]);
    const admin = new Group('Admin', [accounts, new Grant('users:*')]);
    expect(admin.grants('reports:read')).toBe(true);
    expect(admin.grants('users:invite')).toBe(true);
    expect(admin.grants('billing:write')).toBe(false);
    expect(sorted(admin)).toEqual(['invoices:read', 'refunds:create', 'reports:read', 'users:*']);
  });

  test('lists each permission once even when it arrives by several routes', () => {
    const viewer = new Group('Viewer', [new Grant('invoices:read')]);
    const support = new Group('Support', [viewer, new Grant('invoices:read')]);
    const accounts = new Group('Accounts', [viewer]);
    const both = new Group('Both', [support, accounts]);
    expect(sorted(both)).toEqual(['invoices:read']);
  });

  test('a shared subgroup (a diamond) is allowed', () => {
    const viewer = new Group('Viewer', [new Grant('invoices:read')]);
    const a = new Group('A', [viewer]);
    const b = new Group('B', [viewer]);
    expect(() => new Group('Top', [a, b])).not.toThrow();
  });

  test('rejects a cycle when it would be created, and leaves the group unchanged', () => {
    const inner = new Group('Inner', [new Grant('invoices:read')]);
    const outer = new Group('Outer', [inner]);
    expect(() => inner.add(outer)).toThrow(/cycle/);
    expect(() => inner.add(inner)).toThrow(/cycle/);
    expect(sorted(inner)).toEqual(['invoices:read']);
    expect(inner.contains(outer)).toBe(false);
  });

  test('removing a child removes what it granted', () => {
    const refunds = new Grant('refunds:create');
    const accounts = new Group('Accounts', [refunds, new Grant('invoices:read')]);
    accounts.remove(refunds);
    expect(accounts.grants('refunds:create')).toBe(false);
    expect(accounts.grants('invoices:read')).toBe(true);
  });

  test('an empty group grants nothing', () => {
    expect(new Group('Empty').grants('invoices:read')).toBe(false);
    expect(sorted(new Group('Empty'))).toEqual([]);
  });
});

describe('can', () => {
  const viewer = new Group('Viewer', [new Grant('invoices:read')]);
  const refunds = new Group('Refunds', [new Grant('refunds:*')]);

  test('checks every group a user belongs to', () => {
    const user: User = { id: 'u1', groups: [viewer, refunds] };
    expect(can(user, 'invoices:read')).toBe(true);
    expect(can(user, 'refunds:approve')).toBe(true);
    expect(can(user, 'users:invite')).toBe(false);
  });

  test('a user in no group can do nothing', () => {
    expect(can({ id: 'u2', groups: [] }, 'invoices:read')).toBe(false);
  });

  test('a user can be given a single grant directly, because a leaf is a node too', () => {
    expect(can({ id: 'u3', groups: [new Grant('reports:read')] }, 'reports:read')).toBe(true);
  });

  test('solution nodes fit the starter’s interface', () => {
    const nodes: StarterNode[] = [viewer, new Grant('invoices:read')];
    expect(nodes.map((node) => node.name)).toEqual(['Viewer', 'invoices:read']);
  });
});
