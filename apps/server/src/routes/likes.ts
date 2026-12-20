import { createRoute, z } from "@hono/zod-openapi";
import { createRouter } from "../lib/router.ts";
import { LikeStateSchema, ErrorSchema } from "../schema.ts";
import { db } from "../lib/db.ts";
import { slideVisible } from "../lib/slide.ts";
const params = z.object({
  slideId: z.string(),
});
const responses = {
  200: {
    description: "いいね後の状態",
    content: { "application/json": { schema: LikeStateSchema } },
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
const likeSlide = createRoute({
  method: "put",
  path: "/slides/{slideId}/like",
  operationId: "likeSlide",
  summary: "スライドにいいねする",
  tags: ["likes"],
  request: { params },
  responses,
});

const unlikeSlide = createRoute({
  method: "delete",
  path: "/slides/{slideId}/like",
  operationId: "unlikeSlide",
  summary: "スライドのいいねを取り消す",
  tags: ["likes"],
  request: { params },
  responses,
});

const notFound = { code: "SLIDE_NOT_FOUND" as const, message: "スライドが見つかりません" };

export const likeRoutes = createRouter()
  .openapi(likeSlide, async (c) => {
    const { slideId } = c.req.valid("param");
    if (!(await slideVisible(slideId, c.get("username")))) return c.json(notFound, 404);

    const userName = c.get("username");
    await db.like.upsert({
      where: { slideId_userName: { slideId, userName } },
      create: { slideId, userName },
      update: {},
    });
    const likeCount = await db.like.count({ where: { slideId } });
    return c.json({ likeCount, likedByMe: true }, 200);
  })
  .openapi(unlikeSlide, async (c) => {
    const { slideId } = c.req.valid("param");
    if (!(await slideVisible(slideId, c.get("username")))) return c.json(notFound, 404);

    await db.like.deleteMany({ where: { slideId, userName: c.get("username") } });
    const likeCount = await db.like.count({ where: { slideId } });
    return c.json({ likeCount, likedByMe: false }, 200);
  });
