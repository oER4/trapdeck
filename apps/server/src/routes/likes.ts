import { createRoute, z } from "@hono/zod-openapi";
import { createRouter } from "../lib/router.ts";
import { LikeStateSchema, ErrorSchema } from "../schema.ts";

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
    description: "スライドが存在しない（ID の形式違反を含む）",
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

const ULID = /^[0-9A-HJKMNP-TV-Z]{26}$/;
const SLIDES = new Set(["01JABCDEFGHJKMNPQRSTVWXYZ0"]);
const LIKES = new Map<string, Set<string>>(); // slideId → いいねした username の集合

const notFound = { code: "SLIDE_NOT_FOUND" as const, message: "スライドが見つかりません" };
const likersOf = (slideId: string) => {
  let set = LIKES.get(slideId);
  if (!set) LIKES.set(slideId, (set = new Set()));
  return set;
};

export const likeRoutes = createRouter()
  .openapi(likeSlide, (c) => {
    const { slideId } = c.req.valid("param");
    if (!ULID.test(slideId) || !SLIDES.has(slideId)) return c.json(notFound, 404);

    const likers = likersOf(slideId);
    likers.add(c.get("username"));
    return c.json({ likeCount: likers.size, likedByMe: true }, 200);
  })
  .openapi(unlikeSlide, (c) => {
    const { slideId } = c.req.valid("param");
    if (!ULID.test(slideId) || !SLIDES.has(slideId)) return c.json(notFound, 404);

    const likers = likersOf(slideId);
    likers.delete(c.get("username"));
    return c.json({ likeCount: likers.size, likedByMe: false }, 200);
  });
