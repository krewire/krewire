import { createError } from "@krewire/errors";

export class Container {
  private readonly services = new Map<string, unknown>();

  bind(key: string, value: unknown): this {
    this.services.set(key, value);
    return this;
  }

  has(key: string): boolean {
    return this.services.has(key);
  }

  resolve<T>(key: string): T {
    if (!this.services.has(key)) {
      throw createError("NOT_FOUND", `service not bound: ${key}`);
    }
    return this.services.get(key) as T;
  }
}
