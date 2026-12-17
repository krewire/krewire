import { createApp, describe, el, expect, it } from "../dist/index.js";

describe("@krewire/framework", () => {
  it("composes Libraries, TUI, UI, and Test", async () => {
    const app = createApp({ name: "unified-ts", env: "test" });
    app.bind("mode", "unified");
    app.html("/", el("main", {}, el("h1", {}, "Krewire Unified TS")));

    const health = await app.handle(new Request("http://localhost/healthz"));
    expect(health.status).toBe(200);
    const body = (await health.json()) as { status: string; app: string };
    expect(body.status).toBe("ok");

    const home = await app.handle(new Request("http://localhost/"));
    expect(home.status).toBe(200);
    expect(await home.text()).toContain("Krewire Unified TS");
    expect(app.resolve<string>("mode")).toBe("unified");
    expect(app.tui.name).toBe("unified-ts");
  });
});
