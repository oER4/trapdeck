import { describe, expect, it } from "vite-plus/test";
import { ALICE, BOB, call, createSlideRow, json, upload } from "./helpers.ts";

// ALICE の only me（private）スライドを、本人と BOB から見たときの振る舞い
const privateSlide = (input: { tags?: string[] } = {}) =>
  createSlideRow({ uploadedBy: ALICE, visibility: "private", ...input });

const ids = (res: { items: { id: string }[] }) => res.items.map((s) => s.id);

describe("アップロードと更新", () => {
  it("visibility を送らなければ public になる", async () => {
    const slide = await json(await upload());
    expect(slide.visibility).toBe("public");
  });

  it("アップロードのときに private を選べる", async () => {
    const slide = await json(await upload({ visibility: "private" }));
    expect(slide.visibility).toBe("private");
  });

  it("public / private 以外は 400", async () => {
    const res = await upload({ visibility: "friends" });
    expect(res.status).toBe(400);
  });

  it("投稿者は PATCH で公開範囲を切り替えられる", async () => {
    const id = await createSlideRow();
    const toPrivate = await json(
      await call("PATCH", `/slides/${id}`, { json: { visibility: "private" } }),
    );
    expect(toPrivate.visibility).toBe("private");

    const toPublic = await json(
      await call("PATCH", `/slides/${id}`, { json: { visibility: "public" } }),
    );
    expect(toPublic.visibility).toBe("public");
  });
});

describe("投稿者本人には見える", () => {
  it("詳細・一覧・自分の一覧に出る", async () => {
    const id = await privateSlide();

    const detail = await call("GET", `/slides/${id}`);
    expect(detail.status).toBe(200);
    expect((await json(detail)).visibility).toBe("private");

    expect(ids(await json(await call("GET", "/slides")))).toContain(id);
    expect(ids(await json(await call("GET", `/slides?uploadedBy=${ALICE}`)))).toContain(id);
  });
});

describe("ほかの人からは、存在しないのと同じに見える", () => {
  it("詳細・PDF・サムネイルは 404", async () => {
    const id = await privateSlide();
    for (const path of [`/slides/${id}`, `/slides/${id}/file`, `/slides/${id}/thumbnail`]) {
      const res = await call("GET", path, { user: BOB });
      expect(res.status, path).toBe(404);
      expect((await json(res)).code).toBe("SLIDE_NOT_FOUND");
    }
  });

  it("一覧・投稿者での絞り込み・タグでの絞り込みに出ず、total にも数えない", async () => {
    const pub = await createSlideRow({ tags: ["Go"] });
    const priv = await privateSlide({ tags: ["Go"] });

    const all = await json(await call("GET", "/slides", { user: BOB }));
    expect(ids(all)).toContain(pub);
    expect(ids(all)).not.toContain(priv);
    expect(all.total).toBe(1);

    const byUser = await json(await call("GET", `/slides?uploadedBy=${ALICE}`, { user: BOB }));
    expect(ids(byUser)).toEqual([pub]);

    const byTag = await json(await call("GET", "/slides?tag=Go", { user: BOB }));
    expect(ids(byTag)).toEqual([pub]);
  });

  it("検索にも出ない", async () => {
    await privateSlide();
    await createSlideRow({ title: "ひみつの発表", uploadedBy: ALICE, visibility: "private" });
    const res = await json(await call("GET", "/slides?q=ひみつ", { user: BOB }));
    expect(res.items).toEqual([]);
  });

  it("編集・削除は 403 ではなく 404", async () => {
    const id = await privateSlide();
    const patch = await call("PATCH", `/slides/${id}`, { user: BOB, json: { title: "x" } });
    expect(patch.status).toBe(404);
    const del = await call("DELETE", `/slides/${id}`, { user: BOB });
    expect(del.status).toBe(404);
  });

  it("いいね・ブックマーク・コメントは 404", async () => {
    const id = await privateSlide();
    const cases: [string, string, unknown?][] = [
      ["PUT", `/slides/${id}/like`],
      ["DELETE", `/slides/${id}/like`],
      ["PUT", `/slides/${id}/bookmark`],
      ["DELETE", `/slides/${id}/bookmark`],
      ["GET", `/slides/${id}/comments`],
      ["POST", `/slides/${id}/comments`, { body: "こんにちは" }],
    ];
    for (const [method, path, body] of cases) {
      const res = await call(method, path, { user: BOB, json: body });
      expect(res.status, `${method} ${path}`).toBe(404);
    }
  });

  it("タグの件数には、ほかの人の private を数えない", async () => {
    await createSlideRow({ tags: ["Go"] });
    await privateSlide({ tags: ["Go", "Secret"] });

    const bob = await json(await call("GET", "/tags", { user: BOB }));
    expect(bob.items).toEqual([{ name: "Go", slideCount: 1 }]);

    const alice = await json(await call("GET", "/tags"));
    expect(alice.items).toEqual([
      { name: "Go", slideCount: 2 },
      { name: "Secret", slideCount: 1 },
    ]);
  });
});

describe("public から private に変えたとき", () => {
  it("ほかの人のブックマーク一覧から消え、public に戻すとまた出る（データは残す）", async () => {
    const id = await createSlideRow();
    await call("PUT", `/slides/${id}/bookmark`, { user: BOB });
    await call("PUT", `/slides/${id}/like`, { user: BOB });

    await call("PATCH", `/slides/${id}`, { json: { visibility: "private" } });
    expect(ids(await json(await call("GET", "/bookmarks", { user: BOB })))).toEqual([]);

    await call("PATCH", `/slides/${id}`, { json: { visibility: "public" } });
    const back = await json(await call("GET", "/bookmarks", { user: BOB }));
    expect(ids(back)).toEqual([id]);
    expect(back.items[0]).toMatchObject({ bookmarkedByMe: true, likedByMe: true, likeCount: 1 });
  });

  it("前に書いたコメントも、書いた本人ですら編集・削除できない（404）", async () => {
    const id = await createSlideRow();
    const comment = await json(
      await call("POST", `/slides/${id}/comments`, { user: BOB, json: { body: "いいね" } }),
    );
    await call("PATCH", `/slides/${id}`, { json: { visibility: "private" } });

    const edit = await call("PATCH", `/slides/${id}/comments/${comment.id}`, {
      user: BOB,
      json: { body: "編集" },
    });
    expect(edit.status).toBe(404);
    const del = await call("DELETE", `/slides/${id}/comments/${comment.id}`, { user: BOB });
    expect(del.status).toBe(404);
  });
});
