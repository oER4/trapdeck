import { createWriteStream, openAsBlob } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import busboy from "busboy";
import { createMiddleware } from "hono/factory";
import type { Env } from "../env.ts";

export type UploadedFile = { path: string; size: number };

/**
 * multipart/form-data を、ファイルはメモリに持たずに一時ファイルへ流し込むミドルウェア。
 *
 * Hono の form バリデーターは、リクエスト本体を丸ごとメモリに読んでから解析する。
 * 16MB の PDF でもメモリが 100MB 以上増え、本番のコンテナが OOM で落ちていた。
 * そこで、ここで先に解析して結果を `c.req.bodyCache.formData` に入れておく。
 * バリデーターはこれをそのまま使うので、zod による検証と OpenAPI の定義は今まで通り効く。
 *
 * ファイルの欄（fileField）は、一時ファイルを指す Blob（openAsBlob）として渡すので、
 * 中身はディスクに置いたまま。一時ファイルは、後続の処理が終わったら消す。
 */
export const streamUpload = (fileField: string) =>
  createMiddleware<Env>(async (c, next) => {
    const contentType = c.req.header("Content-Type") ?? "";
    const body = c.req.raw.body;
    if (!contentType.startsWith("multipart/form-data") || !body) return next();

    const dir = await mkdtemp(join(tmpdir(), "trapdeck-"));
    try {
      const form = new FormData();
      let upload: (UploadedFile & { name: string; type: string }) | undefined;

      try {
        const bb = busboy({ headers: { "content-type": contentType } });
        const writes: Promise<void>[] = [];
        bb.on("field", (name, value) => form.append(name, value));
        bb.on("file", (name, stream, info) => {
          // 想定外の欄のファイルや 2つ目以降は読み捨てる
          if (name !== fileField || upload) {
            stream.resume();
            return;
          }
          const path = join(dir, "upload");
          const current = { path, size: 0, name: info.filename ?? "", type: info.mimeType };
          upload = current;
          stream.on("data", (chunk: Buffer) => {
            current.size += chunk.length;
          });
          writes.push(pipeline(stream, createWriteStream(path)));
        });
        const done = new Promise<void>((resolve, reject) => {
          bb.on("close", resolve);
          bb.on("error", reject);
        });
        await pipeline(Readable.fromWeb(body as never), bb);
        await done;
        await Promise.all(writes);
      } catch {
        return c.json(
          { code: "VALIDATION_FAILED" as const, message: "フォームを読み取れませんでした" },
          400,
        );
      }

      if (upload) {
        const blob = await openAsBlob(upload.path, { type: upload.type });
        form.append(fileField, new File([blob], upload.name, { type: upload.type }));
        c.set("upload", { path: upload.path, size: upload.size });
      }
      // Hono の form バリデーターが、本体を読み直さずにこれを使う
      c.req.bodyCache.formData = form;
      await next();
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
