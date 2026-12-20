import { readFile } from "node:fs/promises";
import { HeadObjectCommand } from "@aws-sdk/client-s3";
import { monotonicFactory } from "ulid";
import { api } from "../src/app.ts";
import { db } from "../src/lib/db.ts";
import { bucket, s3 } from "../src/lib/s3.ts";

export const ALICE = "alice";
export const BOB = "bob";
export const CAROL = "carol";

// app.request の既定のホスト。CSRF の確認は Origin がこれと同じかを見る
const ORIGIN = "http://localhost";

type CallOptions = {
  /** X-Forwarded-User。null なら付けない（未ログイン） */
  user?: string | null;
  json?: unknown;
  form?: FormData;
  /** false なら Origin を付けない（curl などブラウザ以外からの送信） */
  origin?: boolean;
};

export function call(method: string, path: string, opts: CallOptions = {}) {
  const headers = new Headers();
  if (opts.user !== null) headers.set("X-Forwarded-User", opts.user ?? ALICE);
  if (opts.origin !== false) headers.set("Origin", ORIGIN);
  let body: RequestInit["body"];
  if (opts.json !== undefined) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(opts.json);
  } else if (opts.form) {
    body = opts.form;
  }
  return api.request(path, { method, headers, body });
}

// 返ってきた JSON をテストで読むための型。中身はテストの側で確かめる
export const json = (res: Response): Promise<any> => res.json();

const nextId = monotonicFactory();

type SlideRowInput = {
  uploadedBy?: string;
  title?: string;
  description?: string;
  tags?: string[];
  visibility?: "public" | "private";
};

/** S3 を通さずに、DB にだけスライドを1件入れる。一覧や付け外しのテスト用 */
export async function createSlideRow(input: SlideRowInput = {}) {
  const id = nextId();
  await db.slide.create({
    data: {
      id,
      title: input.title ?? `スライド ${id.slice(-4)}`,
      description: input.description ?? "",
      uploadedBy: input.uploadedBy ?? ALICE,
      pageCount: 1,
      originalFileName: "slide.pdf",
      fileKey: `slides/${id}.pdf`,
      fileSize: 1000,
      thumbnailKey: `slides/${id}.png`,
      visibility: input.visibility ?? "public",
      tags: {
        create: (input.tags ?? []).map((name, position) => ({
          position,
          tag: { connectOrCreate: { where: { name }, create: { name } } },
        })),
      },
    },
  });
  return id;
}

export const fixture = (name: string) => readFile(new URL(`./fixtures/${name}`, import.meta.url));

type UploadInput = {
  user?: string;
  file?: Buffer;
  fileName?: string;
  title?: string;
  description?: string;
  tags?: string[];
  visibility?: string;
  origin?: boolean;
};

/** POST /slides を multipart で呼ぶ。指定しなかった欄は、通る値で埋める */
export async function upload(input: UploadInput = {}) {
  const form = new FormData();
  const bytes = input.file ?? (await fixture("sample.pdf"));
  form.append(
    "file",
    new File([new Uint8Array(bytes)], input.fileName ?? "sample.pdf", { type: "application/pdf" }),
  );
  form.append("title", input.title ?? "テストのスライド");
  if (input.description !== undefined) form.append("description", input.description);
  for (const tag of input.tags ?? []) form.append("tags", tag);
  if (input.visibility !== undefined) form.append("visibility", input.visibility);
  return call("POST", "/slides", { user: input.user, form, origin: input.origin });
}

export const objectExists = (Key: string) =>
  s3.send(new HeadObjectCommand({ Bucket: bucket, Key })).then(
    () => true,
    () => false,
  );
