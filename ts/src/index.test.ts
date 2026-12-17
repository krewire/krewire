import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "./index.ts";

describe("@krewire/framework", () => {
  it("boots providers, binds services, and handles healthz & routes", async () => {
    const app = createApp({ name: "orders-api", env: "test" })
      .use((a) => {
        a.bind("version", "1.0.0");
      })
      .route("GET", "/version", (req) => {
        void req;
        return Response.json({ version: app.resolve<string>("version") });
      });

    const health = await app.handle(new Request("https://krewire.com/healthz"));
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), { status: "ok", app: "orders-api", env: "test" });

    const ver = await app.handle(new Request("https://krewire.com/version"));
    assert.equal(ver.status, 200);
    assert.deepEqual(await ver.json(), { version: "1.0.0" });
  });
});
