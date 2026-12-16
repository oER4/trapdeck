import { describe, expect, it } from "vite-plus/test";
import { BOB, call, json } from "./helpers.ts";

describe("認証", () => {
  it("X-Forwarded-User の名前が /me で返る", async () => {
    const res = await call("GET", "/me", { user: BOB });
    expect(res.status).toBe(200);
    expect(await json(res)).toEqual({ user: { username: BOB } });
  });

  it("X-Forwarded-User がなければ 401", async () => {
    const res = await call("GET", "/me", { user: null });
    expect(res.status).toBe(401);
    expect((await json(res)).code).toBe("UNAUTHENTICATED");
  });

  it("ログインしていなければ、ほかの API も 401", async () => {
    const res = await call("GET", "/slides", { user: null });
    expect(res.status).toBe(401);
  });
});
