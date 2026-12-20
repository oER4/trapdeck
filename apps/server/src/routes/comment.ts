import { createRoute, z } from "@hono/zod-openapi";
import { ulid } from "ulid";
import { createRouter } from "../lib/router.ts";
import {
  CommentInputSchema,
  CommentArraySchema,
  CommentSchema,
  ErrorSchema,
  UlidSchema,
} from "../schema.ts";
import { db } from "../lib/db.ts";
import { slideVisible, visibleTo } from "../lib/slide.ts";
type CommentRow = {
  id: string;
  slideId: string;
  body: string;
  commentedBy: string;
  createdAt: Date;
  editedAt: Date | null;
};
const slideParams = z.object({
  slideId: z.string(),
});
const commentParams = z.object({
  slideId: z.string(),
  commentId: z.string(),
});
const json = <T extends z.ZodType>(schema: T) => ({
  "application/json": { schema },
});
const error = (description: string) => ({
  description,
  content: json(ErrorSchema),
});
const listComments = createRoute({
  method: "get",
  path: "/slides/{slideId}/comments",
  operationId: "listComments",
  summary: "スライドに対するコメント一覧",
  tags: ["comments"],
  request: {
    params: slideParams,
  },
  responses: {
    200: {
      description: "コメントの一覧",
      content: json(CommentArraySchema),
    },
    401: error("User が空"),
    404: error("スライドが存在しない"),
  },
});

const createComment = createRoute({
  method: "post",
  path: "/slides/{slideId}/comments",
  operationId: "createComment",
  summary: "スライドに対するコメントの投稿をする",
  tags: ["comments"],
  request: {
    params: slideParams,
    body: {
      required: true,
      content: json(CommentInputSchema),
    },
  },
  responses: {
    201: { description: "作成されたコメント", content: json(CommentSchema) },
    400: error("本文が空、または長すぎる"),
    401: error("X-Forwarded-User が空"),
    404: error("スライドが存在しない"),
  },
});
const updateComment = createRoute({
  method: "patch",
  path: "/slides/{slideId}/comments/{commentId}",
  operationId: "updateComment",
  summary: "コメントの更新",
  tags: ["comments"],
  request: {
    params: commentParams,
    body: {
      required: true,
      content: json(CommentInputSchema),
    },
  },
  responses: {
    200: { description: "更新後のコメント", content: json(CommentSchema) },
    400: error("本文が空、または長すぎる"),
    401: error("X-Forwarded-User が空"),
    403: error("投稿者本人ではない"),
    404: error("コメントが存在しない"),
  },
});

const deleteComment = createRoute({
  method: "delete",
  path: "/slides/{slideId}/comments/{commentId}",
  operationId: "deleteComment",
  summary: "コメントを削除する（投稿者本人、またはスライドの投稿者）",
  tags: ["comments"],
  request: { params: commentParams },
  responses: {
    204: { description: "削除完了" },
    401: error("X-Forwarded-User が空"),
    403: error("削除する権限がない"),
    404: error("コメントが存在しない"),
  },
});
const slideNotFound = { code: "SLIDE_NOT_FOUND" as const, message: "スライドが見つかりません" };
const commentNotFound = { code: "COMMENT_NOT_FOUND" as const, message: "コメントが見つかりません" };
const forbidden = { code: "FORBIDDEN" as const, message: "この操作は許可されていません" };

const toComment = (row: CommentRow) => ({
  id: row.id,
  slideId: row.slideId,
  body: row.body,
  commentedBy: row.commentedBy,
  createdAt: row.createdAt.toISOString(),
  updatedAt: (row.editedAt ?? row.createdAt).toISOString(),
});
// 見えないスライドのコメントは、書いた本人であっても 404 にする
const findComment = (slideId: string, commentId: string, me: string) =>
  UlidSchema.safeParse(slideId).success && UlidSchema.safeParse(commentId).success
    ? db.comment.findFirst({
        where: { id: commentId, slideId, slide: visibleTo(me) },
        include: { slide: { select: { uploadedBy: true } } },
      })
    : null;

export const commentRoutes = createRouter()
  .openapi(listComments, async (c) => {
    const { slideId } = c.req.valid("param");
    if (!(await slideVisible(slideId, c.get("username")))) return c.json(slideNotFound, 404);

    const rows = await db.comment.findMany({ where: { slideId }, orderBy: { id: "asc" } });
    c.header("Cache-Control", "private, no-cache");
    return c.json({ items: rows.map(toComment), total: rows.length }, 200);
  })
  .openapi(createComment, async (c) => {
    const { slideId } = c.req.valid("param");
    const { body } = c.req.valid("json");
    if (!(await slideVisible(slideId, c.get("username")))) return c.json(slideNotFound, 404);

    const row = await db.comment.create({
      data: { id: ulid(), slideId, body, commentedBy: c.get("username") },
    });
    return c.json(toComment(row), 201);
  })
  .openapi(updateComment, async (c) => {
    const { slideId, commentId } = c.req.valid("param");
    const { body } = c.req.valid("json");
    const row = await findComment(slideId, commentId, c.get("username"));
    if (!row) return c.json(commentNotFound, 404);
    if (row.commentedBy !== c.get("username")) return c.json(forbidden, 403);

    const updated = await db.comment.update({
      where: { id: commentId },
      data: { body, editedAt: new Date() },
    });
    return c.json(toComment(updated), 200);
  })
  .openapi(deleteComment, async (c) => {
    const { slideId, commentId } = c.req.valid("param");
    const me = c.get("username");
    const row = await findComment(slideId, commentId, me);
    if (!row) return c.json(commentNotFound, 404);

    if (row.commentedBy !== me && row.slide.uploadedBy !== me) return c.json(forbidden, 403);

    await db.comment.delete({ where: { id: commentId } });
    return c.body(null, 204);
  });
