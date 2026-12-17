import { expandConfigSecrets } from "@krewire/config";
import { createError } from "@krewire/errors";
import { Logger } from "@krewire/log";
import { App as TuiApp } from "@krewire/tui";
import { el, render, type VNode } from "@krewire/ui";

export { describe, expect, it, test } from "@krewire/test";
export { el, render, type VNode } from "@krewire/ui";
export { App as TuiApp } from "@krewire/tui";

export interface FrameworkConfig {
  name: string;
  env?: string;
  healthPath?: string;
}

export type RouteHandler = (req: Request) => Promise<Response> | Response;
export type Provider = (app: KrewireApp) => Promise<void> | void;

export class KrewireApp {
  readonly config: Required<FrameworkConfig>;
  readonly logger: Logger;
  readonly tui: TuiApp;
  private readonly routes = new Map<string, RouteHandler>();
  private readonly providers: Provider[] = [];
  private readonly services = new Map<string, unknown>();
  private booted = false;

  constructor(cfg: FrameworkConfig) {
    this.config = {
      name: cfg.name,
      env: cfg.env ?? "development",
      healthPath: cfg.healthPath ?? "/healthz",
    };
    this.logger = new Logger({ service: this.config.name });
    this.tui = new TuiApp({
      name: this.config.name,
      version: "0.1.0",
      summary: "Krewire Unified Framework CLI",
    });
    this.route("GET", this.config.healthPath, () =>
      Response.json({ status: "ok", app: this.config.name, env: this.config.env }),
    );
  }

  use(provider: Provider): this {
    this.providers.push(provider);
    return this;
  }

  bind(key: string, value: unknown): this {
    this.services.set(key, value);
    return this;
  }

  resolve<T>(key: string): T {
    if (!this.services.has(key)) {
      throw createError("NOT_FOUND", `service not bound: ${key}`);
    }
    return this.services.get(key) as T;
  }

  route(method: string, path: string, handler: RouteHandler): this {
    this.routes.set(`${method.toUpperCase()} ${path}`, handler);
    return this;
  }

  renderUI(node: VNode | string): string {
    return render(node);
  }

  html(path: string, node: VNode | string): this {
    return this.route("GET", path, () =>
      new Response(render(node), {
        status: 200,
        headers: { "content-type": "text/html; charset=utf-8" },
      }),
    );
  }

  async boot(envSource: Record<string, string | undefined> = process.env): Promise<void> {
    if (this.booted) return;
    expandConfigSecrets(this.config, envSource);
    for (const p of this.providers) {
      await p(this);
    }
    this.booted = true;
  }

  async handle(req: Request): Promise<Response> {
    await this.boot();
    const url = new URL(req.url);
    const handler = this.routes.get(`${req.method.toUpperCase()} ${url.pathname}`);
    if (!handler) {
      return new Response(render(el("h1", {}, "404 Not Found")), {
        status: 404,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
    return await handler(req);
  }
}

export function createApp(cfg: FrameworkConfig): KrewireApp {
  return new KrewireApp(cfg);
}
