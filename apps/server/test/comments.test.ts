import { describe, expect, it } from "vite-plus/test";
import { ALICE, BOB, CAROL, call, createSlideRow, json } from "./helpers.ts";

const MISSING_ID = "01AAAAAAAAAAAAAAAAAAAAAAAA";

/** ALICE のスライドに、BOB がコメントした状態を作る */
async function slideWithComment() {
  const slideId = await createSlideRow({ uploadedBy: ALICE });
  const comment = await json(
    await call("POST", `/slides/${slideId}/comments`, { user: BOB, json: { body: "いいね" } }),
  );
  return { slideId, commentId: comment.id as string };
}

describe("コメントの投稿と一覧", () => {
  it("投稿すると 201 で、一覧に古い順で出る", async () => {
    const slideId = await createSlideRow();

    const first = await call("POST", `/slides/${slideId}/comments`, {
      user: BOB,
      json: { body: "1つ目" },
    });
    expect(first.status).toBe(201);
    const created = await json(first);
    expect(created).toMatchObject({ slideId, body: "1つ目", commentedBy: BOB });
    // 一度も編集していないので、作成と更新の時刻は同じ
    expect(created.updatedAt).toBe(created.createdAt);

    await call("POST", `/slides/${slideId}/comments`, { json: { body: "2つ目" } });

    const list = await json(await call("GET", `/slides/${slideId}/comments`));
    expect(list.total).toBe(2);
    expect(list.items.map((c: { body: string }) => c.body)).toEqual(["1つ目", "2つ目"]);
  });

  it("空白だけ、または 2000 文字を超える本文は 400", async () => {
    const slideId = await createSlideRow();
    for (const body of ["   ", "あ".repeat(2001)]) {
      const res = await call("POST", `/slides/${slideId}/comments`, { json: { body } });
      expect(res.status).toBe(400);
      expect((await json(res)).code).toBe("VALIDATION_FAILED");
    }
  });

  it("ないスライドには書けない", async () => {
    const res = await call("POST", `/slides/${MISSING_ID}/comments`, { json: { body: "x" } });
    expect(res.status).toBe(404);
    expect((await json(res)).code).toBe("SLIDE_NOT_FOUND");
  });
});

describe("コメントの編集", () => {
  it("書いた本人は編集でき、updatedAt が変わる", async () => {
    const { slideId, commentId } = await slideWithComment();

    const res = await call("PATCH", `/slides/${slideId}/comments/${commentId}`, {
      user: BOB,
      json: { body: "直しました" },
    });
    expect(res.status).toBe(200);
    const updated = await json(res);
    expect(updated.body).toBe("直しました");
    expect(updated.updatedAt).not.toBe(updated.createdAt);
  });

  it("本人以外は、スライドの投稿者でも編集できない", async () => {
    const { slideId, commentId } = await slideWithComment();
    for (const user of [ALICE, CAROL]) {
      const res = await call("PATCH", `/slides/${slideId}/comments/${commentId}`, {
        user,
        json: { body: "書き換え" },
      });
      expect(res.status, user).toBe(403);
      expect((await json(res)).code).toBe("FORBIDDEN");
    }
  });
});

describe("コメントの削除", () => {
  it("書いた本人は消せる", async () => {
    const { slideId, commentId } = await slideWithComment();
    const res = await call("DELETE", `/slides/${slideId}/comments/${commentId}`, { user: BOB });
    expect(res.status).toBe(204);
    expect((await json(await call("GET", `/slides/${slideId}/comments`))).total).toBe(0);
  });

  it("スライドの投稿者も消せる", async () => {
    const { slideId, commentId } = await slideWithComment();
    const res = await call("DELETE", `/slides/${slideId}/comments/${commentId}`, { user: ALICE });
    expect(res.status).toBe(204);
  });

  it("関係ない人は消せない", async () => {
    const { slideId, commentId } = await slideWithComment();
    const res = await call("DELETE", `/slides/${slideId}/comments/${commentId}`, { user: CAROL });
    expect(res.status).toBe(403);
    expect((await json(await call("GET", `/slides/${slideId}/comments`))).total).toBe(1);
  });

  it("別のスライドの id と組み合わせると 404", async () => {
    const { commentId } = await slideWithComment();
    const other = await createSlideRow();
    const res = await call("DELETE", `/slides/${other}/comments/${commentId}`, { user: BOB });
    expect(res.status).toBe(404);
    expect((await json(res)).code).toBe("COMMENT_NOT_FOUND");
  });
});
