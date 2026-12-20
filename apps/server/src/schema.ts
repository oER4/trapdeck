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

export const bookmarkStateSchema = z
  .object({
    bookmarkedByMe: z.boolean(),
  })
  .openapi("BookmarkState");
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

export const UlidSchema = z
  .string()
  .regex(/^[0-9A-HJKMNP-TV-Z]{26}$/)
  .openapi("Ulid", { example: "01JABCDEFGHJKMNPQRSTVWXYZ0" });

export const VisibilitySchema = z.enum(["public", "private"]).openapi("Visibility", {
  description: "public: 部員みんなに見える / private: 投稿者だけに見える（only me）",
});

export const SlideSummarySchema = z
  .object({
    id: UlidSchema,
    title: z.string().min(1).max(255),
    uploadedBy: z.string().min(1).max(64),
    visibility: VisibilitySchema,
    thumbnailUrl: z.string().openapi({
      format: "uri-reference",
      example: "/api/v1/slides/01JABCDEFGHJKMNPQRSTVWXYZ0/thumbnail",
    }),
    tags: z.array(z.string()),
    likeCount: z.number().int().min(0),
    likedByMe: z.boolean(),
    bookmarkedByMe: z.boolean(),
  })
  .openapi("SlideSummary");

export const SlideDetailSchema = SlideSummarySchema.extend({
  description: z.string().max(4000),
  createdAt: z.iso.datetime(),
  fileUrl: z.string().openapi({
    format: "uri-reference",
    example: "/api/v1/slides/01JABCDEFGHJKMNPQRSTVWXYZ0/file",
  }),
}).openapi("SlideDetail");

export const SlideListSchema = z
  .object({
    items: z.array(SlideSummarySchema),
    nextCursor: UlidSchema.nullable(),
    total: z.number().int().min(0).optional(),
  })
  .openapi("SlideList");
