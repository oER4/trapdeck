import type { z } from "@hono/zod-openapi";
import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import type { ErrorCodeSchema } from "../schema.ts";

type ErrorBody = {
  code: z.infer<typeof ErrorCodeSchema>;
  message: string;
};

const codeByStatus: Partial<Record<number, ErrorBody>> = {
  400: {
    code: "VALIDATION_FAILED",
    message: "リクエストの形式が不正です",
  },
  403: {
    code: "CSRF_REJECTED",
    message: "不正な送信元からのリクエストです",
  },
  415: {
    code: "UNSUPPORTED_MEDIA_TYPE",
    message: "content-typeが不正です",
  },
};

export const handleError = (err: Error, c: Context) => {
  if (err instanceof HTTPException) {
    const status = err.status as ContentfulStatusCode;
    const mapped = codeByStatus[status];
    if (mapped) return c.json(mapped, status);
  }
  console.error(err);
  return c.json(
    {
      code: "INTERNAL_ERROR",
      message: "サーバーでエラーが発生しました",
    } satisfies ErrorBody,
    500,
  );
};
export const handleNotFound = (c: Context) =>
  c.json(
    {
      code: "NOT_FOUND",
      message: "API が見つかりません",
    } satisfies ErrorBody,
    404,
  );
