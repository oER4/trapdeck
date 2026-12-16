import { describe, expect, it } from "vite-plus/test";
import { ALICE, BOB, call, createSlideRow, json } from "./helpers.ts";

const MISSING_ID = "01AAAAAAAAAAAAAAAAAAAAAAAA";

describe("GET /slides", () => {
  it("新しい順に並び、1ページ目だけ total を返す", async () => {
    const ids = [];
    for (let i = 0; i < 5; i++) ids.push(await createSlideRow());

    const first = await json(await call("GET", "/slides?limit=2"));
    expect(first.items.map((s: { id: string }) => s.id)).toEqual([ids[4], ids[3]]);
    expect(first.total).toBe(5);
    expect(first.nextCursor).toBe(ids[3]);

    const second = await json(await call("GET", `/slides?limit=2&after=${first.nextCursor}`));
    expect(second.items.map((s: { id: string }) => s.id)).toEqual([ids[2], ids[1]]);
    expect(second.total).toBeUndefined();

    const last = await json(await call("GET", `/slides?limit=2&after=${second.nextCursor}`));
    expect(last.items.map((s: { id: string }) => s.id)).toEqual([ids[0]]);
    expect(last.nextCursor).toBeNull();
  });

  it("投稿者とタグで絞り込める", async () => {
    const mine = await createSlideRow({ uploadedBy: ALICE, tags: ["Go"] });
    const bobs = await createSlideRow({ uploadedBy: BOB, tags: ["React"] });

    const byUser = await json(await call("GET", `/slides?uploadedBy=${BOB}`));
    expect(byUser.items.map((s: { id: string }) => s.id)).toEqual([bobs]);

    const byTag = await json(await call("GET", "/slides?tag=Go"));
    expect(byTag.items.map((s: { id: string }) => s.id)).toEqual([mine]);
  });

  it("q はタイトル・説明・タグのどれかに含まれるものを返す", async () => {
    const byTitle = await createSlideRow({ title: "Rust 入門" });
    const byDesc = await createSlideRow({ description: "Rust で書いた" });
    const byTag = await createSlideRow({ tags: ["Rust"] });
    await createSlideRow({ title: "関係ない" });

    const res = await json(await call("GET", `/slides?q=${encodeURIComponent("Rust")}`));
    expect(res.items.map((s: { id: string }) => s.id).sort()).toEqual(
      [byTitle, byDesc, byTag].sort(),
    );
  });

  it("q の % と _ は、ワイルドカードではなく文字どおりに扱う", async () => {
    const hit = await createSlideRow({ title: "達成率 100%" });
    await createSlideRow({ title: "達成率 1000" });

    const percent = await json(await call("GET", `/slides?q=${encodeURIComponent("100%")}`));
    expect(percent.items.map((s: { id: string }) => s.id)).toEqual([hit]);

    const underscore = await json(await call("GET", `/slides?q=${encodeURIComponent("_")}`));
    expect(underscore.items).toEqual([]);
  });

  it("クエリの形式が違えば 400", async () => {
    for (const query of ["limit=0", "limit=101", "after=not-a-ulid"]) {
      const res = await call("GET", `/slides?${query}`);
      expect(res.status, query).toBe(400);
      expect((await json(res)).code).toBe("VALIDATION_FAILED");
    }
  });
});

describe("GET /slides/{id}", () => {
  it("詳細を返す", async () => {
    const id = await createSlideRow({ title: "詳細", description: "説明文", tags: ["Go", "LT"] });

    const res = await call("GET", `/slides/${id}`);
    expect(res.status).toBe(200);
    expect(await json(res)).toMatchObject({
      id,
      title: "詳細",
      description: "説明文",
      uploadedBy: ALICE,
      tags: ["Go", "LT"],
      likeCount: 0,
      likedByMe: false,
      bookmarkedByMe: false,
      fileUrl: `/api/v1/slides/${id}/file`,
      thumbnailUrl: `/api/v1/slides/${id}/thumbnail`,
    });
  });

  it("ない id も、ULID の形をしていない id も 404", async () => {
    for (const id of [MISSING_ID, "not-a-ulid", "01aaaaaaaaaaaaaaaaaaaaaaaa"]) {
      const res = await call("GET", `/slides/${id}`);
      expect(res.status, id).toBe(404);
      expect((await json(res)).code).toBe("SLIDE_NOT_FOUND");
    }
  });

  it("ファイルとサムネイルも、ない id なら 404", async () => {
    for (const path of ["file", "thumbnail"]) {
      const res = await call("GET", `/slides/${MISSING_ID}/${path}`);
      expect(res.status, path).toBe(404);
    }
  });
});

describe("GET /tags", () => {
  it("使われている数の多い順に返し、使われていないタグは出さない", async () => {
    await createSlideRow({ tags: ["Go", "React"] });
    await createSlideRow({ tags: ["Go"] });
    const orphan = await createSlideRow({ tags: ["Lonely"] });
    await call("DELETE", `/slides/${orphan}`);

    const res = await json(await call("GET", "/tags"));
    expect(res.items).toEqual([
      { name: "Go", slideCount: 2 },
      { name: "React", slideCount: 1 },
    ]);
  });

  it("q は前方一致", async () => {
    await createSlideRow({ tags: ["Go", "Golang", "Rust"] });

    const res = await json(await call("GET", "/tags?q=Go"));
    expect(res.items.map((t: { name: string }) => t.name).sort()).toEqual(["Go", "Golang"]);
  });
});
