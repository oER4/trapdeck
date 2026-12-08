import { createRoute, z } from "@hono/zod-openapi";
import { ulid } from "ulid";
import { COMMENTS, type CommentRow, SLIDES, ULID } from "../lib/dev-store.ts";
import { createRouter } from "../lib/router.ts";
import { CommentInputSchema, CommentArraySchema, CommentSchema, ErrorSchema } from "../schema.ts";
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
const findComment = (slideId: string, commentId: string) => {
  const row = COMMENTS.get(commentId);
  return row && row.slideId === slideId ? row : undefined;
};

export const commentRoutes = createRouter()
  .openapi(listComments, (c) => {
    const { slideId } = c.req.valid("param");
    if (!ULID.test(slideId) || !SLIDES.has(slideId)) return c.json(slideNotFound, 404);

    const items = [...COMMENTS.values()]
      .filter((row) => row.slideId === slideId)
      .toSorted((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
      .map(toComment);
    c.header("Cache-Control", "private, no-cache");
    return c.json({ items, total: items.length }, 200);
  })
  .openapi(createComment, (c) => {
    const { slideId } = c.req.valid("param");
    const { body } = c.req.valid("json");
    if (!ULID.test(slideId) || !SLIDES.has(slideId)) return c.json(slideNotFound, 404);

    const row: CommentRow = {
      id: ulid(),
      slideId,
      body,
      commentedBy: c.get("username"),
      createdAt: new Date(),
      editedAt: null,
    };
    COMMENTS.set(row.id, row);
    return c.json(toComment(row), 201);
  })
  .openapi(updateComment, (c) => {
    const { slideId, commentId } = c.req.valid("param");
    const { body } = c.req.valid("json");
    const row = findComment(slideId, commentId);
    if (!row) return c.json(commentNotFound, 404);
    if (row.commentedBy !== c.get("username")) return c.json(forbidden, 403);

    row.body = body;
    row.editedAt = new Date();
    return c.json(toComment(row), 200);
  })
  .openapi(deleteComment, (c) => {
    const { slideId, commentId } = c.req.valid("param");
    const row = findComment(slideId, commentId);
    if (!row) return c.json(commentNotFound, 404);

    const me = c.get("username");
    const slideOwner = SLIDES.get(slideId)?.uploadedBy;
    if (row.commentedBy !== me && slideOwner !== me) return c.json(forbidden, 403);

    COMMENTS.delete(commentId);
    return c.body(null, 204);
  });
