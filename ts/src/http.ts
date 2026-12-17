import { render, type VNode } from "@krewire/ui";

export type RouteHandler = (req: Request) => Promise<Response> | Response;
export type Middleware = (req: Request, next: RouteHandler) => Promise<Response> | Response;

export class HttpKernel {
  private readonly routes = new Map<string, RouteHandler>();
  private readonly middlewares: Middleware[] = [];

  use(mw: Middleware): this {
    this.middlewares.push(mw);
    return this;
  }

  route(method: string, path: string, handler: RouteHandler): this {
    this.routes.set(`${method.toUpperCase()} ${path}`, handler);
    return this;
  }

  async handle(req: Request): Promise<Response> {
    const url = new URL(req.url);
    const matched = this.routes.get(`${req.method.toUpperCase()} ${url.pathname}`);
    const base: RouteHandler =
      matched ??
      (() =>
        new Response(render({ tag: "h1", attrs: {}, children: ["404 Not Found"] } as VNode), {
          status: 404,
          headers: { "content-type": "text/html; charset=utf-8" },
        }));

    const chain = this.middlewares.reduceRight<RouteHandler>(
      (next, mw) => (r) => mw(r, next),
      base,
    );
    return await chain(req);
  }
}
