import { createRoute, z } from "@hono/zod-openapi";
import { createRouter } from "../lib/router.ts";
import { ErrorSchema, SlideDetailSchema, UlidSchema } from "../schema.ts";
import { db } from "../lib/db.ts";
import { detailSelect } from "../lib/slide.ts";
import { toSlideDetail } from "../lib/slide.ts";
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

const slideNotFound = { code: "SLIDE_NOT_FOUND" as const, message: "スライドが見つかりません" };

export const slideRoutes = createRouter().openapi(getSlide, async (c) => {
  const { slideId } = c.req.valid("param");
  const me = c.get("username");
  if (!UlidSchema.safeParse(slideId).success) return c.json(slideNotFound, 404);

  const row = await db.slide.findUnique({ where: { id: slideId }, select: detailSelect(me) });
  if (!row) return c.json(slideNotFound, 404);
  c.header("Cache-Control", "private, no-cache");
  return c.json(toSlideDetail(row), 200);
});
