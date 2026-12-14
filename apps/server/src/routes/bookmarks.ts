import { createRoute, z } from "@hono/zod-openapi";
import { createRouter } from "../lib/router.ts";
import { bookmarkStateSchema, ErrorSchema } from "../schema.ts";
import { db } from "../lib/db.ts";
import { slideExists } from "../lib/slide.ts";
import { ulid } from "ulid";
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
    description: "スライドが存在しない）",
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

const notFound = { code: "SLIDE_NOT_FOUND" as const, message: "スライドが見つかりません" };

export const bookMarkRoutes = createRouter()
  .openapi(bookMarkSlide, async (c) => {
    const { slideId } = c.req.valid("param");
    if (!(await slideExists(slideId))) return c.json(notFound, 404);

    const userName = c.get("username");
    await db.bookmark.upsert({
      where: { userName_slideId: { userName, slideId } },
      create: { id: ulid(), userName, slideId },
      update: {},
    });
    const likeCount = await db.like.count({ where: { slideId } });
    return c.json({ bookmarkedByMe: true }, 200);
  })
  .openapi(disbookMarkSlide, async (c) => {
    const { slideId } = c.req.valid("param");
    if (!(await slideExists(slideId))) return c.json(notFound, 404);

    await db.like.deleteMany({ where: { slideId, userName: c.get("username") } });
    const likeCount = await db.like.count({ where: { slideId } });
    return c.json({ bookmarkedByMe: false }, 200);
  });
