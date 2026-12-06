import { createRoute, z } from "@hono/zod-openapi";
import { createRouter } from "../lib/router.ts";
import { TagListSchema, ErrorSchema } from "../schema.ts";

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

const TAGS = [
  { name: "Go", slideCount: 12 },
  { name: "TypeScript", slideCount: 8 },
  { name: "Golang", slideCount: 2 },
  { name: "Rust", slideCount: 5 },
];

export const tagRoutes = createRouter().openapi(tagLists, (c) => {
  const { name, limit } = c.req.valid("query");
  const prefix = name?.trim().normalize("NFKC").toLowerCase() ?? "";

  const items = TAGS.filter((t) => t.name.toLowerCase().startsWith(prefix))
    .toSorted((a, b) => b.slideCount - a.slideCount)
    .slice(0, limit);

  c.header("Cache-Control", "private, max-age=60");
  return c.json({ items }, 200);
});
