import { createRoute, z } from "@hono/zod-openapi";
import { createRouter } from "../lib/router.ts";
import { ErrorSchema, SlideDetailSchema, UlidSchema, SlideListSchema } from "../schema.ts";
import { db } from "../lib/db.ts";
import { detailSelect, summarySelect, toSlideDetail, toSlideSummary } from "../lib/slide.ts";
import type { Prisma } from "../generated/prisma/client.ts";
import { escapeLike } from "../lib/like.ts";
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
    const total = after ? undefined : await db.slide.count({ where });
    const rows = await db.slide.findMany({
      where: after ? { AND: [where, { id: { lt: after } }] } : where,
      orderBy: { id: "desc" },
      take: limit + 1,
      select: summarySelect(me),
    });

    const page = rows.slice(0, limit);
    const nextCursor = rows.length > limit ? (page.at(-1)?.id ?? null) : null;

    c.header("Cache-Control", "private, no-cache");
    return c.json({ items: page.map(toSlideSummary), nextCursor, total }, 200);
  });
