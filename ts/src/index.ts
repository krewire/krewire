import { expandConfigSecrets } from "@krewire/config";
import { Logger } from "@krewire/log";
import { App as TuiApp } from "@krewire/tui";
import { render, type VNode } from "@krewire/ui";
import { Container } from "./container.js";
import { HttpKernel, type Middleware, type RouteHandler } from "./http.js";

export { Container } from "./container.js";
export { HttpKernel, type Middleware, type RouteHandler } from "./http.js";
export { describe, el, expect, it, render, test, TuiApp, type VNode } from "./bridges.js";

export interface FrameworkConfig {
  name: string;
  env?: string;
  healthPath?: string;
  readyPath?: string;
}

export interface FrameworkModule {
  name: string;
  register?(app: KrewireApp): Promise<void> | void;
  boot?(app: KrewireApp): Promise<void> | void;
  shutdown?(): Promise<void> | void;
}

export type Provider = (app: KrewireApp) => Promise<void> | void;

export class KrewireApp {
  readonly config: Required<FrameworkConfig>;
  readonly logger: Logger;
  readonly container = new Container();
  readonly http = new HttpKernel();
  readonly tui: TuiApp;
  private readonly modules: FrameworkModule[] = [];
  private readonly providers: Provider[] = [];
  private booted = false;

  constructor(cfg: FrameworkConfig) {
    this.config = {
      name: cfg.name,
      env: cfg.env ?? "development",
      healthPath: cfg.healthPath ?? "/healthz",
      readyPath: cfg.readyPath ?? "/readyz",
    };
    this.logger = new Logger({ service: this.config.name });
    this.tui = new TuiApp({
      name: this.config.name,
      version: "0.1.0",
      summary: "Krewire Production Composite Framework",
    });

    this.container.bind("config", this.config);
    this.container.bind("logger", this.logger);

    this.http.use(async (req, next) => {
      const res = await next(req);
      res.headers.set("X-Content-Type-Options", "nosniff");
      res.headers.set("X-Frame-Options", "DENY");
      return res;
    });

    this.http.route("GET", this.config.healthPath, () =>
      Response.json({ status: "ok", app: this.config.name, env: this.config.env }),
    );
    this.http.route("GET", this.config.readyPath, () =>
      Response.json({ status: this.booted ? "ready" : "starting", app: this.config.name }),
    );
  }

  registerModule(...mods: FrameworkModule[]): this {
    this.modules.push(...mods);
    return this;
  }

  use(provider: Provider): this {
    this.providers.push(provider);
    return this;
  }

  bind(key: string, value: unknown): this {
    this.container.bind(key, value);
    return this;
  }

  resolve<T>(key: string): T {
    return this.container.resolve<T>(key);
  }

  route(method: string, path: string, handler: RouteHandler): this {
    this.http.route(method, path, handler);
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
    for (const m of this.modules) {
      await m.register?.(this);
    }
    for (const p of this.providers) {
      await p(this);
    }
    for (const m of this.modules) {
      await m.boot?.(this);
    }
    this.booted = true;
  }

  async shutdown(): Promise<void> {
    for (let i = this.modules.length - 1; i >= 0; i--) {
      await this.modules[i].shutdown?.();
    }
  }

  async handle(req: Request): Promise<Response> {
    await this.boot();
    return await this.http.handle(req);
  }
}

export function createApp(cfg: FrameworkConfig): KrewireApp {
  return new KrewireApp(cfg);
}
