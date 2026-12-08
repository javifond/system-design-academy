/** In-memory Storage double for tests. Optional hooks make individual methods throw. */
export class FakeStorage implements Storage {
  private map = new Map<string, string>();
  failSet: Error | null = null;

  get length(): number {
    return this.map.size;
  }
  clear(): void {
    this.map.clear();
  }
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  key(index: number): string | null {
    return [...this.map.keys()][index] ?? null;
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
  setItem(key: string, value: string): void {
    if (this.failSet) throw this.failSet;
    this.map.set(key, value);
  }
  keys(): string[] {
    return [...this.map.keys()];
  }
}
