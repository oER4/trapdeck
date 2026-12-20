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
      q: z.string().max(64).optional(),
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
  const { q, limit } = c.req.valid("query");
  const me = c.get("username");
  const prefix = escapeLike(q?.trim().normalize("NFKC") ?? "");

  // 数えるのは me に見えるスライドだけ（public か、自分の private）。
  // Prisma の orderBy は「条件付きの件数」で並べられないので、ここだけ SQL で書く
  const rows = await db.$queryRaw<{ name: string; slideCount: bigint | number }[]>`
    SELECT t.name AS name, COUNT(*) AS slideCount
    FROM tags t
    JOIN slide_tags st ON st.tag_id = t.id
    JOIN slides s ON s.id = st.slide_id
    WHERE t.name LIKE CONCAT(${prefix}, '%')
      AND (s.visibility = 'public' OR s.uploaded_by = ${me})
    GROUP BY t.id, t.name
    ORDER BY slideCount DESC, t.name ASC
    LIMIT ${limit}
  `;

  c.header("Cache-Control", "private, max-age=60");
  return c.json(
    { items: rows.map((t) => ({ name: t.name, slideCount: Number(t.slideCount) })) },
    200,
  );
});
