import { describe, expect, it } from "vite-plus/test";
import { db } from "../src/lib/db.ts";
import {
  ALICE,
  BOB,
  call,
  createSlideRow,
  fixture,
  json,
  objectExists,
  upload,
} from "./helpers.ts";

const MISSING_ID = "01AAAAAAAAAAAAAAAAAAAAAAAA";

const keysOf = (id: string) =>
  db.slide.findUniqueOrThrow({
    where: { id },
    select: { fileKey: true, thumbnailKey: true, pageCount: true },
  });

describe("POST /slides（アップロード）", () => {
  it("PDF を受け取り、S3 に本体とサムネイルを置いて 201 を返す", async () => {
    const res = await upload({ title: "はじめての発表", description: "説明" });
    expect(res.status).toBe(201);
    const slide = await json(res);
    expect(slide).toMatchObject({
      title: "はじめての発表",
      description: "説明",
      uploadedBy: ALICE,
    });

    const row = await keysOf(slide.id);
    expect(row.pageCount).toBe(2);
    expect(await objectExists(row.fileKey)).toBe(true);
    expect(await objectExists(row.thumbnailKey)).toBe(true);
  });

  it("アップロードしたファイルとサムネイルを配れる", async () => {
    const slide = await json(await upload());

    const file = await call("GET", `/slides/${slide.id}/file`);
    expect(file.status).toBe(200);
    expect(file.headers.get("content-type")).toBe("application/pdf");
    const bytes = Buffer.from(await file.arrayBuffer());
    expect(bytes.equals(await fixture("sample.pdf"))).toBe(true);

    const thumb = await call("GET", `/slides/${slide.id}/thumbnail`);
    expect(thumb.status).toBe(200);
    expect(thumb.headers.get("content-type")).toBe("image/png");
    // PNG の先頭の8バイト
    expect(Buffer.from(await thumb.arrayBuffer()).subarray(0, 8)).toEqual(
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    );
  });

  it("タグは trim と NFKC をかけ、大文字小文字の違いだけの重複はまとめる", async () => {
    const slide = await json(await upload({ tags: [" Ｇｏ ", "New", "new", "LT"] }));
    expect(slide.tags).toEqual(["Go", "New", "LT"]);
  });

  it("登録済みのタグと大文字小文字だけ違うと 400 TAG_CASE_CONFLICT", async () => {
    await createSlideRow({ tags: ["Go"] });
    const res = await upload({ tags: ["go"] });
    expect(res.status).toBe(400);
    expect((await json(res)).code).toBe("TAG_CASE_CONFLICT");
  });

  it("PDF でないファイルは 400 INVALID_FILE_TYPE", async () => {
    for (const name of ["not-pdf.txt", "broken.pdf"]) {
      const res = await upload({ file: await fixture(name), fileName: name });
      expect(res.status, name).toBe(400);
      expect((await json(res)).code).toBe("INVALID_FILE_TYPE");
    }
  });

  it("開くのにパスワードが要る PDF は 400 ENCRYPTED_PDF", async () => {
    const res = await upload({ file: await fixture("encrypted.pdf") });
    expect(res.status).toBe(400);
    expect((await json(res)).code).toBe("ENCRYPTED_PDF");
  });

  it("印刷禁止などの権限だけかかった PDF は受け取る", async () => {
    const res = await upload({ file: await fixture("restricted.pdf") });
    expect(res.status).toBe(201);
  });

  it("50MB を超えると 413 FILE_TOO_LARGE", async () => {
    const pdf = await fixture("sample.pdf");
    const big = Buffer.concat([pdf, Buffer.alloc(50 * 1024 * 1024 + 1 - pdf.length)]);
    const res = await upload({ file: big });
    expect(res.status).toBe(413);
    expect((await json(res)).code).toBe("FILE_TOO_LARGE");
  });

  it("タイトルが空、または 25 文字を超えると 400", async () => {
    for (const title of ["", "   ", "あ".repeat(26)]) {
      const res = await upload({ title });
      expect(res.status, JSON.stringify(title)).toBe(400);
      expect((await json(res)).code).toBe("VALIDATION_FAILED");
    }
    expect((await upload({ title: "あ".repeat(25) })).status).toBe(201);
  });

  it("タグが 11 個以上なら 400", async () => {
    const tags = Array.from({ length: 11 }, (_, i) => `tag${i}`);
    const res = await upload({ tags });
    expect(res.status).toBe(400);
  });

  it("Origin のない multipart の送信は CSRF として 403", async () => {
    const res = await upload({ origin: false });
    expect(res.status).toBe(403);
    expect((await json(res)).code).toBe("CSRF_REJECTED");
  });
});

describe("PATCH /slides/{id}（編集）", () => {
  it("送った欄だけ変わり、送らなかった欄はそのまま", async () => {
    const id = await createSlideRow({ title: "前", description: "説明", tags: ["Go"] });

    const res = await call("PATCH", `/slides/${id}`, { json: { title: "後" } });
    expect(res.status).toBe(200);
    expect(await json(res)).toMatchObject({ title: "後", description: "説明", tags: ["Go"] });
  });

  it("タグを付け替えると、どこにも使われなくなったタグは消える", async () => {
    const id = await createSlideRow({ tags: ["Lonely"] });

    const res = await call("PATCH", `/slides/${id}`, { json: { tags: ["Go", "Ｒｅａｃｔ"] } });
    expect((await json(res)).tags).toEqual(["Go", "React"]);
    expect(await db.tag.findUnique({ where: { name: "Lonely" } })).toBeNull();
  });

  it("ほかのスライドでも使われているタグは、外しても消えない", async () => {
    const id = await createSlideRow({ tags: ["Go"] });
    await createSlideRow({ tags: ["Go"] });

    await call("PATCH", `/slides/${id}`, { json: { tags: [] } });
    expect(await db.tag.findUnique({ where: { name: "Go" } })).not.toBeNull();
  });

  it("表記ゆれのタグは 400 TAG_CASE_CONFLICT", async () => {
    const id = await createSlideRow();
    await createSlideRow({ tags: ["Go"] });

    const res = await call("PATCH", `/slides/${id}`, { json: { tags: ["go"] } });
    expect(res.status).toBe(400);
    expect((await json(res)).code).toBe("TAG_CASE_CONFLICT");
  });

  it("投稿者以外は 403 で、中身は変わらない", async () => {
    const id = await createSlideRow({ uploadedBy: ALICE, title: "元のまま" });

    const res = await call("PATCH", `/slides/${id}`, { user: BOB, json: { title: "乗っ取り" } });
    expect(res.status).toBe(403);
    expect((await json(res)).code).toBe("FORBIDDEN");
    expect((await json(await call("GET", `/slides/${id}`))).title).toBe("元のまま");
  });

  it("タイトルが 25 文字を超えると 400", async () => {
    const id = await createSlideRow();
    const res = await call("PATCH", `/slides/${id}`, { json: { title: "あ".repeat(26) } });
    expect(res.status).toBe(400);
  });

  it("ないスライドなら 404", async () => {
    const res = await call("PATCH", `/slides/${MISSING_ID}`, { json: { title: "x" } });
    expect(res.status).toBe(404);
  });
});

describe("DELETE /slides/{id}（削除）", () => {
  it("投稿者は消せる。S3 のファイル、いいね、コメント、使われなくなったタグも消える", async () => {
    const slide = await json(await upload({ tags: ["Lonely"] }));
    const { fileKey, thumbnailKey } = await keysOf(slide.id);
    await call("PUT", `/slides/${slide.id}/like`, { user: BOB });
    await call("POST", `/slides/${slide.id}/comments`, { user: BOB, json: { body: "x" } });

    const res = await call("DELETE", `/slides/${slide.id}`);
    expect(res.status).toBe(204);

    expect((await call("GET", `/slides/${slide.id}`)).status).toBe(404);
    expect(await objectExists(fileKey)).toBe(false);
    expect(await objectExists(thumbnailKey)).toBe(false);
    expect(await db.like.count()).toBe(0);
    expect(await db.comment.count()).toBe(0);
    expect(await db.tag.findUnique({ where: { name: "Lonely" } })).toBeNull();
  });

  it("投稿者以外は 403 で、消えない", async () => {
    const id = await createSlideRow({ uploadedBy: ALICE });
    const res = await call("DELETE", `/slides/${id}`, { user: BOB });
    expect(res.status).toBe(403);
    expect((await call("GET", `/slides/${id}`)).status).toBe(200);
  });

  it("ないスライドなら 404", async () => {
    const res = await call("DELETE", `/slides/${MISSING_ID}`);
    expect(res.status).toBe(404);
  });
});
