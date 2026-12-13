import { createRoute, z } from "@hono/zod-openapi";
import { createRouter } from "../lib/router.ts";
import { TagListSchema, ErrorSchema } from "../schema.ts";
import { db } from "../lib/db.ts";
import { escapeLike } from "../lib/like.ts";
const tagLists = createRoute({
  method: "get",
  path: "/tags",
  operationId: "tagLists",
  summary: "スライドのタグ一覧",
  tags: ["meta"],
  request: {
    query: z.object({
      name: z.string().max(64).optional(),
      limit: z.coerce.number().int().min(1).max(500).default(50),
    }),
  },
  responses: {
    200: {
      description: "使用の降順",
      content: { "application/json": { schema: TagListSchema } },
    },
    400: {
      description: "不正なクエリ",
      content: { "application/json": { schema: ErrorSchema } },
    },
    401: {
      description: "ユーザー名無し",
      content: { "application/json": { schema: ErrorSchema } },
    },
  },
});

export const tagRoutes = createRouter().openapi(tagLists, async (c) => {
  const { name, limit } = c.req.valid("query");
  const prefix = escapeLike(name?.trim().normalize("NFKC") ?? "");

  const rows = await db.tag.findMany({
    where: { name: { startsWith: prefix }, slides: { some: {} } },
    select: { name: true, _count: { select: { slides: true } } },
    orderBy: [{ slides: { _count: "desc" } }, { name: "asc" }],
    take: limit,
  });

  c.header("Cache-Control", "private, max-age=60");
  return c.json({ items: rows.map((t) => ({ name: t.name, slideCount: t._count.slides })) }, 200);
});
