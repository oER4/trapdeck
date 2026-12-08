import { z } from "@hono/zod-openapi";
export const ErrorCodeSchema = z
  .enum([
    "VALIDATION_FAILED",
    "TAG_CASE_CONFLICT",
    "UNAUTHENTICATED",
    "FORBIDDEN",
    "CSRF_REJECTED",
    "SLIDE_NOT_FOUND",
    "COMMENT_NOT_FOUND",
    "INVALID_FILE_TYPE",
    "ENCRYPTED_PDF",
    "FILE_TOO_LARGE",
    "UNSUPPORTED_MEDIA_TYPE",
    "INTERNAL_ERROR",
    "NOT_FOUND",
  ])
  .openapi("ErrorCode");

export const ErrorSchema = z
  .object({
    code: ErrorCodeSchema,
    message: z.string(),
    details: z.array(z.object({ field: z.string(), message: z.string() })).optional(),
  })
  .openapi("Error");

export const UserSchema = z
  .object({
    username: z.string().min(1),
  })
  .openapi("User");

export const TagSchema = z
  .object({
    name: z.string().min(1),
    slideCount: z.number().int().min(0),
  })
  .openapi("Tag");

export const TagListSchema = z
  .object({
    items: z.array(TagSchema),
  })
  .openapi("TagList");

export const LikeStateSchema = z
  .object({
    likeCount: z.number().int().min(0),
    likedByMe: z.boolean(),
  })
  .openapi("LikeState");

export const CommentSchema = z
  .object({
    id: z.string(),
    slideId: z.string(),
    body: z.string(),
    commentedBy: z.string(),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
  })
  .openapi("Comment");

export const CommentArraySchema = z
  .object({
    items: z.array(CommentSchema),
    total: z.number().int().min(0),
  })
  .openapi("CommentList");

export const CommentInputSchema = z
  .object({
    body: z.string().trim().min(1).max(2000),
  })
  .openapi("CommentInput");
