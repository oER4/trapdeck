import { createRoute, z } from "@hono/zod-openapi";
import type { Prisma } from "../generated/prisma/client.ts";
import { db } from "../lib/db.ts";
import { escapeLike } from "../lib/like.ts";
import { createRouter } from "../lib/router.ts";
import { bucket, s3 } from "../lib/s3.ts";
import {
  deleteOrphanTags,
  checkTagConflicts,
  normalizeTags,
  TagConflictError,
} from "../lib/tags.ts";
import { detailSelect, listSlidePage, toSlideDetail, visibleSlideWhere } from "../lib/slide.ts";
import {
  ErrorSchema,
  SlideDetailSchema,
  SlideListSchema,
  UlidSchema,
  VisibilitySchema,
} from "../schema.ts";
import {
  DeleteObjectsCommand,
  GetObjectCommand,
  NoSuchKey,
  PutObjectCommand,
} from "@aws-sdk/client-s3";
import { bodyLimit } from "hono/body-limit";
import { createReadStream } from "node:fs";
import { mkdtemp, open, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ulid } from "ulid";
import { inspectPdf, PdfError, renderThumbnail } from "../lib/pdf.ts";
import { streamUpload } from "../lib/upload.ts";
const MAX_FILE_SIZE = 50 * 1024 * 1024;
const getSlide = createRoute({
  method: "get",
  path: "/slides/{slideId}",
  operationId: "getSlide",
  summary: "スライドを取得",
  tags: ["slides"],
  request: {
    params: z.object({ slideId: z.string() }),
  },
  responses: {
    200: {
      description: "スライドの詳細を取得",
      content: { "application/json": { schema: SlideDetailSchema } },
    },
    401: {
      description: "user無し",
      content: { "application/json": { schema: ErrorSchema } },
    },
    404: {
      description: "スライドが存在しない",
      content: { "application/json": { schema: ErrorSchema } },
    },
  },
});

const getSlideList = createRoute({
  method: "get",
  path: "/slides",
  operationId: "listSlides",
  summary: "スライドを一括取得",
  tags: ["slides"],
  request: {
    query: z.object({
      limit: z.coerce.number().int().min(1).max(100).default(24),
      after: UlidSchema.optional(),
      uploadedBy: z.string().min(1).max(64).optional(),
      tag: z.string().min(1).max(64).optional(),
      q: z.string().max(200).optional(),
    }),
  },
  responses: {
    200: {
      description: "スライドの一覧を取得",
      content: { "application/json": { schema: SlideListSchema } },
    },
    400: {
      description: "不正なクエリ",
      content: { "application/json": { schema: ErrorSchema } },
    },
    401: {
      description: "user無し",
      content: { "application/json": { schema: ErrorSchema } },
    },
  },
});

const getSlideFile = createRoute({
  method: "get",
  path: "/slides/{slideId}/file",
  operationId: "getSlideFile",
  summary: "スライドのファイルを取得",
  tags: ["slides"],
  request: {
    params: z.object({ slideId: z.string() }),
  },
  responses: {
    200: {
      description: "PDF 本体",
      content: { "application/pdf": { schema: z.string().openapi({ format: "binary" }) } },
    },
    401: {
      description: "user無し",
      content: { "application/json": { schema: ErrorSchema } },
    },
    404: {
      description: "スライドが存在しない",
      content: { "application/json": { schema: ErrorSchema } },
    },
  },
});
const getSlideThumbnail = createRoute({
  method: "get",
  path: "/slides/{slideId}/thumbnail",
  operationId: "getSlideThumbnail",
  summary: "スライドのサムネイルを取得",
  tags: ["slides"],
  request: {
    params: z.object({ slideId: z.string() }),
  },
  responses: {
    200: {
      description: "サムネイル 本体",
      content: { "image/png": { schema: z.string().openapi({ format: "binary" }) } },
    },
    401: {
      description: "user無し",
      content: { "application/json": { schema: ErrorSchema } },
    },
    404: {
      description: "スライドが存在しない",
      content: { "application/json": { schema: ErrorSchema } },
    },
  },
});

const createSlide = createRoute({
  method: "post",
  path: "/slides",
  operationId: "createSlide",
  summary: "スライドをアップロード",

  middleware: [
    bodyLimit({
      maxSize: MAX_FILE_SIZE + 1024 * 1024,
      onError: (c) =>
        c.json({ code: "FILE_TOO_LARGE" as const, message: "ファイルは 50MB までです" }, 413),
    }),
    // PDF をメモリに持たず一時ファイルに流し込む（バリデーターより先に動かす）
    streamUpload("file"),
  ] as const,
  tags: ["slides"],
  request: {
    body: {
      required: true,
      content: {
        "multipart/form-data": {
          schema: z.object({
            file: z.instanceof(File).openapi({ type: "string", format: "binary" }),
            title: z.string().trim().min(1).max(25),
            description: z.string().min(0).max(4000).default(""),
            tags: z.preprocess(
              (v) => (v === undefined ? [] : Array.isArray(v) ? v : [v]),
              z.array(z.string().trim().min(1).max(64)).max(10),
            ),
            visibility: VisibilitySchema.default("public"),
          }),
        },
      },
    },
  },
  responses: {
    201: {
      description: "スライドの詳細",
      content: { "application/json": { schema: SlideDetailSchema } },
    },
    400: {
      description: "不正なスライド",
      content: { "application/json": { schema: ErrorSchema } },
    },
    401: {
      description: "user無し",
      content: { "application/json": { schema: ErrorSchema } },
    },
    413: {
      description: "スライドが50MB超えた場合",
      content: { "application/json": { schema: ErrorSchema } },
    },
  },
});

const updateSlide = createRoute({
  method: "patch",
  path: "/slides/{slideId}",
  operationId: "updateSlide",
  summary: "スライドの更新",
  tags: ["slides"],
  request: {
    params: z.object({ slideId: z.string() }),
    body: {
      required: true,
      content: {
        "application/json": {
          schema: z.object({
            title: z.string().trim().min(1).max(25).optional(),
            description: z.string().max(4000).optional(),
            tags: z.array(z.string().trim().min(1).max(64)).max(10).optional(),
            visibility: VisibilitySchema.optional(),
          }),
        },
      },
    },
  },
  responses: {
    200: {
      description: "スライドの詳細情報",
      content: { "application/json": { schema: SlideDetailSchema } },
    },
    400: {
      description: "不正なスライド",
      content: { "application/json": { schema: ErrorSchema } },
    },
    401: {
      description: "user無し",
      content: { "application/json": { schema: ErrorSchema } },
    },
    403: {
      description: "不正なuser",
      content: { "application/json": { schema: ErrorSchema } },
    },
    404: {
      description: "スライドが存在しない",
      content: { "application/json": { schema: ErrorSchema } },
    },
  },
});

const deleteSlide = createRoute({
  method: "delete",
  path: "/slides/{slideId}",
  operationId: "deleteSlide",
  summary: "スライドの削除",
  tags: ["slides"],
  request: {
    params: z.object({ slideId: z.string() }),
  },
  responses: {
    204: {
      description: "スライドの削除に成功",
    },
    401: {
      description: "user無し",
      content: { "application/json": { schema: ErrorSchema } },
    },
    403: {
      description: "不正なuser",
      content: { "application/json": { schema: ErrorSchema } },
    },
    404: {
      description: "スライドが存在しない",
      content: { "application/json": { schema: ErrorSchema } },
    },
  },
});

const slideNotFound = { code: "SLIDE_NOT_FOUND" as const, message: "スライドが見つかりません" };

export const slideRoutes = createRouter()
  .openapi(getSlide, async (c) => {
    const { slideId } = c.req.valid("param");
    const where = visibleSlideWhere(slideId, c.get("username"));
    if (!where) return c.json(slideNotFound, 404);

    const row = await db.slide.findFirst({ where, select: detailSelect(c.get("username")) });
    if (!row) return c.json(slideNotFound, 404);
    c.header("Cache-Control", "private, no-cache");
    return c.json(toSlideDetail(row), 200);
  })
  .openapi(getSlideList, async (c) => {
    const { limit, after, uploadedBy, tag, q } = c.req.valid("query");
    const me = c.get("username");
    const where: Prisma.SlideWhereInput = {};
    if (uploadedBy) where.uploadedBy = uploadedBy;
    if (tag) where.tags = { some: { tag: { name: tag.trim().normalize("NFKC") } } };
    if (q) {
      const k = escapeLike(q.trim().normalize("NFKC"));
      where.OR = [
        { title: { contains: k } },
        { description: { contains: k } },
        { tags: { some: { tag: { name: { contains: k } } } } },
      ];
    }

    c.header("Cache-Control", "private, no-cache");
    return c.json(await listSlidePage(where, { limit, after }, me), 200);
  })
  .openapi(getSlideFile, async (c) => {
    const { slideId } = c.req.valid("param");
    const where = visibleSlideWhere(slideId, c.get("username"));
    if (!where) return c.json(slideNotFound, 404);

    const slide = await db.slide.findFirst({
      where,
      select: { fileKey: true, fileSize: true, originalFileName: true },
    });
    if (!slide) return c.json(slideNotFound, 404);

    const obj = await s3
      .send(new GetObjectCommand({ Bucket: bucket, Key: slide.fileKey }))
      .catch((e) => {
        if (e instanceof NoSuchKey) return null;
        throw e;
      });
    if (!obj?.Body) return c.json(slideNotFound, 404);
    return c.body(obj.Body.transformToWebStream(), 200, {
      "Content-Type": "application/pdf",
      "Content-Length": String(obj.ContentLength),
      "Cache-Control": "private, max-age=31536000, immutable",
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(slide.originalFileName)}`,
    });
  })
  .openapi(getSlideThumbnail, async (c) => {
    const { slideId } = c.req.valid("param");
    const where = visibleSlideWhere(slideId, c.get("username"));
    if (!where) return c.json(slideNotFound, 404);

    const slide = await db.slide.findFirst({
      where,
      select: { thumbnailKey: true },
    });
    if (!slide) return c.json(slideNotFound, 404);

    const obj = await s3
      .send(new GetObjectCommand({ Bucket: bucket, Key: slide.thumbnailKey }))
      .catch((e) => {
        if (e instanceof NoSuchKey) return null;
        throw e;
      });
    if (!obj?.Body) return c.json(slideNotFound, 404);

    return c.body(obj?.Body.transformToWebStream(), 200, {
      "Content-Type": "image/png",
      "Content-Length": String(obj?.ContentLength),
      "Cache-Control": "private, max-age=31536000, immutable",
    });
  })
  .openapi(createSlide, async (c) => {
    const me = c.get("username");
    const { file, title, description, tags: rawTags, visibility } = c.req.valid("form");

    // streamUpload が一時ファイルに書き出したもの。以降は中身をメモリに読まずに扱う
    const upload = c.get("upload");
    if (!upload)
      return c.json({ code: "VALIDATION_FAILED" as const, message: "入力が正しくありません" }, 400);
    if (upload.size > MAX_FILE_SIZE)
      return c.json({ code: "FILE_TOO_LARGE" as const, message: "ファイルは 50MB までです" }, 413);
    const head = Buffer.alloc(5);
    const fh = await open(upload.path, "r");
    try {
      await fh.read(head, 0, 5, 0);
    } finally {
      await fh.close();
    }
    if (!head.equals(Buffer.from("%PDF-")))
      return c.json(
        { code: "INVALID_FILE_TYPE" as const, message: "PDF ファイルを選んでください" },
        400,
      );

    const tags = normalizeTags(rawTags);
    try {
      await checkTagConflicts(tags);
    } catch (e) {
      if (e instanceof TagConflictError)
        return c.json({ code: "TAG_CASE_CONFLICT" as const, message: e.message }, 400);
      throw e;
    }

    const dir = await mkdtemp(join(tmpdir(), "trapdeck-"));
    let pages: number;
    let thumbnail: Buffer;
    try {
      ({ pages } = await inspectPdf(upload.path));
      thumbnail = await renderThumbnail(upload.path, dir);
    } catch (e) {
      if (e instanceof PdfError) {
        const message =
          e.code === "ENCRYPTED_PDF"
            ? "パスワード付きの PDF はアップロードできません"
            : "PDF として読み込めませんでした";
        return c.json({ code: e.code, message }, 400);
      }
      throw e;
    } finally {
      await rm(dir, { recursive: true, force: true });
    }

    const id = ulid();
    const fileKey = `slides/${id}.pdf`;
    const thumbnailKey = `slides/${id}.png`;
    await s3.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: fileKey,
        Body: createReadStream(upload.path),
        ContentLength: upload.size,
        ContentType: "application/pdf",
      }),
    );
    await s3.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: thumbnailKey,
        Body: thumbnail,
        ContentType: "image/png",
      }),
    );

    try {
      await db.slide.create({
        data: {
          id,
          title,
          description,
          uploadedBy: me,
          pageCount: pages,
          originalFileName: file.name.slice(0, 255),
          fileKey,
          fileSize: upload.size,
          thumbnailKey,
          visibility,
          tags: {
            create: tags.map((name, position) => ({
              position,
              tag: { connectOrCreate: { where: { name }, create: { name } } },
            })),
          },
        },
      });
    } catch (e) {
      await s3.send(
        new DeleteObjectsCommand({
          Bucket: bucket,
          Delete: { Objects: [{ Key: fileKey }, { Key: thumbnailKey }] },
        }),
      );
      throw e;
    }

    const row = await db.slide.findUniqueOrThrow({ where: { id }, select: detailSelect(me) });
    return c.json(toSlideDetail(row), 201);
  })
  .openapi(updateSlide, async (c) => {
    const { slideId } = c.req.valid("param");
    const { title, description, tags: rawTags, visibility } = c.req.valid("json");
    const me = c.get("username");
    // 見えないスライドは、403 ではなく 404（あること自体を知らせない）
    const where = visibleSlideWhere(slideId, me);
    if (!where) return c.json(slideNotFound, 404);

    const slide = await db.slide.findFirst({
      where,
      select: { uploadedBy: true },
    });
    if (!slide) return c.json(slideNotFound, 404);
    if (slide.uploadedBy !== me)
      return c.json({ code: "FORBIDDEN" as const, message: "自分のスライドだけ編集できます" }, 403);

    const tags = rawTags && normalizeTags(rawTags);
    if (tags) {
      try {
        await checkTagConflicts(tags);
      } catch (e) {
        if (e instanceof TagConflictError)
          return c.json({ code: "TAG_CASE_CONFLICT" as const, message: e.message }, 400);
        throw e;
      }
    }
    await db.slide.update({
      where: { id: slideId },
      data: {
        title,
        description,
        visibility,
        ...(tags && {
          tags: {
            deleteMany: {},
            create: tags.map((name, position) => ({
              position,
              tag: { connectOrCreate: { where: { name }, create: { name } } },
            })),
          },
        }),
      },
    });
    if (tags) await deleteOrphanTags();
    const row = await db.slide.findUniqueOrThrow({
      where: { id: slideId },
      select: detailSelect(me),
    });
    return c.json(toSlideDetail(row), 200);
  })
  .openapi(deleteSlide, async (c) => {
    const { slideId } = c.req.valid("param");
    const me = c.get("username");
    const where = visibleSlideWhere(slideId, me);
    if (!where) return c.json(slideNotFound, 404);
    const slide = await db.slide.findFirst({
      where,
      select: { uploadedBy: true, fileKey: true, thumbnailKey: true },
    });
    if (!slide) return c.json(slideNotFound, 404);

    if (slide.uploadedBy !== me)
      return c.json({ code: "FORBIDDEN" as const, message: "自分のスライドだけ削除できます" }, 403);
    await db.slide.delete({ where: { id: slideId } });
    await deleteOrphanTags();
    await s3
      .send(
        new DeleteObjectsCommand({
          Bucket: bucket,
          Delete: { Objects: [{ Key: slide.fileKey }, { Key: slide.thumbnailKey }] },
        }),
      )
      .catch((e) => console.error(e));
    return c.body(null, 204);
  });
