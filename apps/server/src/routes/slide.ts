import { createRoute, z } from "@hono/zod-openapi";
import type { Prisma } from "../generated/prisma/client.ts";
import { db } from "../lib/db.ts";
import { escapeLike } from "../lib/like.ts";
import { createRouter } from "../lib/router.ts";
import { bucket, s3 } from "../lib/s3.ts";
import { detailSelect, listSlidePage, toSlideDetail } from "../lib/slide.ts";
import { ErrorSchema, SlideDetailSchema, SlideListSchema, UlidSchema } from "../schema.ts";
import { GetObjectCommand, NoSuchKey } from "@aws-sdk/client-s3";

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

const slideNotFound = { code: "SLIDE_NOT_FOUND" as const, message: "スライドが見つかりません" };

export const slideRoutes = createRouter()
  .openapi(getSlide, async (c) => {
    const { slideId } = c.req.valid("param");
    const me = c.get("username");
    if (!UlidSchema.safeParse(slideId).success) return c.json(slideNotFound, 404);

    const row = await db.slide.findUnique({ where: { id: slideId }, select: detailSelect(me) });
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
    if (!UlidSchema.safeParse(slideId).success) return c.json(slideNotFound, 404);

    const slide = await db.slide.findUnique({
      where: { id: slideId },
      select: { fileKey: true, fileSize: true, originalFileName: true },
    });
    if (!slide) return c.json(slideNotFound, 404);

    const obj = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: slide.fileKey }));
    if (!obj.Body) return c.json(slideNotFound, 404);

    return c.body(obj.Body.transformToWebStream(), 200, {
      "Content-Type": "application/pdf",
      "Content-Length": String(obj.ContentLength),
      "Cache-Control": "private, max-age=31536000, immutable",
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(slide.originalFileName)}`,
    });
  })
  .openapi(getSlideThumbnail, async (c) => {
    const { slideId } = c.req.valid("param");
    if (!UlidSchema.safeParse(slideId).success) return c.json(slideNotFound, 404);

    const slide = await db.slide.findUnique({
      where: { id: slideId },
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
  });
