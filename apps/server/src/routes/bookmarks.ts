import { createRoute, z } from "@hono/zod-openapi";
import { createRouter } from "../lib/router.ts";
import { bookmarkStateSchema, ErrorSchema, UlidSchema, SlideListSchema } from "../schema.ts";
import { db } from "../lib/db.ts";
import { slideVisible, listSlidePage } from "../lib/slide.ts";
import { ulid } from "ulid";
import type { Prisma } from "../generated/prisma/client.ts";
const params = z.object({
  slideId: z.string(),
});
const responses = {
  200: {
    description: "bookmark後の状態",
    content: { "application/json": { schema: bookmarkStateSchema } },
  },
  401: {
    description: "user無し",
    content: { "application/json": { schema: ErrorSchema } },
  },
  404: {
    description: "スライドが存在しない",
    content: { "application/json": { schema: ErrorSchema } },
  },
};
const bookMarkSlide = createRoute({
  method: "put",
  path: "/slides/{slideId}/bookmark",
  operationId: "bookmarkSlide",
  summary: "スライドにブックマークをする",
  tags: ["bookmarks"],
  request: { params },
  responses,
});

const disbookMarkSlide = createRoute({
  method: "delete",
  path: "/slides/{slideId}/bookmark",
  operationId: "unbookmarkSlide",
  summary: "スライドブックマークを取り消す",
  tags: ["bookmarks"],
  request: { params },
  responses,
});
const listBookmarks = createRoute({
  method: "get",
  path: "/bookmarks",
  operationId: "listBookmarks",
  summary: "ブックマークの一覧を取り出す",
  tags: ["bookmarks"],
  request: {
    query: z.object({
      limit: z.coerce.number().int().min(1).max(100).default(24),
      after: UlidSchema.optional(),
    }),
  },
  responses: {
    200: {
      description: "ブックマークしたスライドの一覧",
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
const notFound = { code: "SLIDE_NOT_FOUND" as const, message: "スライドが見つかりません" };

export const bookmarkRoutes = createRouter()
  .openapi(bookMarkSlide, async (c) => {
    const { slideId } = c.req.valid("param");
    if (!(await slideVisible(slideId, c.get("username")))) return c.json(notFound, 404);

    const userName = c.get("username");
    await db.bookmark.upsert({
      where: { userName_slideId: { userName, slideId } },
      create: { id: ulid(), userName, slideId },
      update: {},
    });
    return c.json({ bookmarkedByMe: true }, 200);
  })
  .openapi(disbookMarkSlide, async (c) => {
    const { slideId } = c.req.valid("param");
    if (!(await slideVisible(slideId, c.get("username")))) return c.json(notFound, 404);

    await db.bookmark.deleteMany({ where: { slideId, userName: c.get("username") } });
    return c.json({ bookmarkedByMe: false }, 200);
  })
  .openapi(listBookmarks, async (c) => {
    const { limit, after } = c.req.valid("query");
    const me = c.get("username");
    const where: Prisma.SlideWhereInput = {};
    where.bookmarks = { some: { userName: me } };
    c.header("Cache-Control", "private, no-cache");
    return c.json(await listSlidePage(where, { limit, after }, me), 200);
  });
