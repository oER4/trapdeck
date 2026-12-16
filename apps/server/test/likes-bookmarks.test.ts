import { describe, expect, it } from "vite-plus/test";
import { ALICE, BOB, call, createSlideRow, json } from "./helpers.ts";

const MISSING_ID = "01AAAAAAAAAAAAAAAAAAAAAAAA";

describe("いいね", () => {
  it("何度押しても1回分。人ごとに数える", async () => {
    const id = await createSlideRow();

    expect(await json(await call("PUT", `/slides/${id}/like`))).toEqual({
      likeCount: 1,
      likedByMe: true,
    });
    expect(await json(await call("PUT", `/slides/${id}/like`))).toEqual({
      likeCount: 1,
      likedByMe: true,
    });
    expect(await json(await call("PUT", `/slides/${id}/like`, { user: BOB }))).toEqual({
      likeCount: 2,
      likedByMe: true,
    });

    const detail = await json(await call("GET", `/slides/${id}`, { user: BOB }));
    expect(detail).toMatchObject({ likeCount: 2, likedByMe: true });
  });

  it("取り消しも何度やっても同じ。自分の分だけ消える", async () => {
    const id = await createSlideRow();
    await call("PUT", `/slides/${id}/like`);
    await call("PUT", `/slides/${id}/like`, { user: BOB });

    expect(await json(await call("DELETE", `/slides/${id}/like`))).toEqual({
      likeCount: 1,
      likedByMe: false,
    });
    expect(await json(await call("DELETE", `/slides/${id}/like`))).toEqual({
      likeCount: 1,
      likedByMe: false,
    });
  });

  it("ないスライドなら 404", async () => {
    const res = await call("PUT", `/slides/${MISSING_ID}/like`);
    expect(res.status).toBe(404);
    expect((await json(res)).code).toBe("SLIDE_NOT_FOUND");
  });
});

describe("ブックマーク", () => {
  it("何度押しても1件。一覧に出て、取り消すと消える", async () => {
    const id = await createSlideRow();

    expect(await json(await call("PUT", `/slides/${id}/bookmark`))).toEqual({
      bookmarkedByMe: true,
    });
    await call("PUT", `/slides/${id}/bookmark`);

    const list = await json(await call("GET", "/bookmarks"));
    expect(list.items.map((s: { id: string }) => s.id)).toEqual([id]);
    expect(list.total).toBe(1);

    expect(await json(await call("DELETE", `/slides/${id}/bookmark`))).toEqual({
      bookmarkedByMe: false,
    });
    expect(await json(await call("DELETE", `/slides/${id}/bookmark`))).toEqual({
      bookmarkedByMe: false,
    });
    expect((await json(await call("GET", "/bookmarks"))).items).toEqual([]);
  });

  it("一覧には自分のブックマークだけが出る", async () => {
    const mine = await createSlideRow();
    const bobs = await createSlideRow();
    await call("PUT", `/slides/${mine}/bookmark`, { user: ALICE });
    await call("PUT", `/slides/${bobs}/bookmark`, { user: BOB });

    const list = await json(await call("GET", "/bookmarks", { user: ALICE }));
    expect(list.items.map((s: { id: string }) => s.id)).toEqual([mine]);
  });

  it("ないスライドなら 404", async () => {
    const res = await call("PUT", `/slides/${MISSING_ID}/bookmark`);
    expect(res.status).toBe(404);
  });
});

describe("いいねとブックマークは互いに影響しない", () => {
  it("ブックマークを外しても、いいねは残る", async () => {
    const id = await createSlideRow();
    await call("PUT", `/slides/${id}/like`);
    await call("PUT", `/slides/${id}/bookmark`);

    await call("DELETE", `/slides/${id}/bookmark`);
    expect(await json(await call("GET", `/slides/${id}`))).toMatchObject({
      likeCount: 1,
      likedByMe: true,
      bookmarkedByMe: false,
    });
  });

  it("いいねを外しても、ブックマークは残る", async () => {
    const id = await createSlideRow();
    await call("PUT", `/slides/${id}/like`);
    await call("PUT", `/slides/${id}/bookmark`);

    await call("DELETE", `/slides/${id}/like`);
    expect(await json(await call("GET", `/slides/${id}`))).toMatchObject({
      likeCount: 0,
      likedByMe: false,
      bookmarkedByMe: true,
    });
  });
});
