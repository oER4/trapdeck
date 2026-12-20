import { db } from "./db.ts";
import { UlidSchema } from "../schema.ts";
import type { Prisma } from "../generated/prisma/client.ts";
/**
 * me に見えるスライドだけに絞る条件。public か、自分が投稿したもの。
 * 見えないスライドは「存在しない」と同じに扱う（404 を返し、一覧にも出さない）
 */
export const visibleTo = (me: string) =>
  ({ OR: [{ visibility: "public" }, { uploadedBy: me }] }) satisfies Prisma.SlideWhereInput;

/** me に見えるスライドの1件を探す条件。id が ULID の形でなければ null */
export const visibleSlideWhere = (slideId: string, me: string): Prisma.SlideWhereInput | null =>
  UlidSchema.safeParse(slideId).success ? { AND: [{ id: slideId }, visibleTo(me)] } : null;

/** スライドがあり、かつ me に見えるか */
export const slideVisible = async (slideId: string, me: string) => {
  const where = visibleSlideWhere(slideId, me);
  return where !== null && (await db.slide.count({ where })) > 0;
};

export const summarySelect = (me: string) =>
  ({
    id: true,
    title: true,
    uploadedBy: true,
    visibility: true,
    tags: { orderBy: { position: "asc" }, select: { tag: { select: { name: true } } } },
    _count: { select: { likes: true } },
    likes: { where: { userName: me }, select: { userName: true }, take: 1 },
    bookmarks: { where: { userName: me }, select: { id: true }, take: 1 },
  }) satisfies Prisma.SlideSelect;
type SummaryRow = Prisma.SlideGetPayload<{ select: ReturnType<typeof summarySelect> }>;
type DetailRow = Prisma.SlideGetPayload<{ select: ReturnType<typeof detailSelect> }>;
export const detailSelect = (me: string) =>
  ({ ...summarySelect(me), description: true, createdAt: true }) satisfies Prisma.SlideSelect;
export const toSlideSummary = (row: SummaryRow) => ({
  id: row.id,
  title: row.title,
  uploadedBy: row.uploadedBy,
  visibility: row.visibility,
  thumbnailUrl: `/api/v1/slides/${row.id}/thumbnail`,
  tags: row.tags.map((t) => t.tag.name),
  likeCount: row._count.likes,
  likedByMe: row.likes.length > 0,
  bookmarkedByMe: row.bookmarks.length > 0,
});

export const toSlideDetail = (row: DetailRow) => ({
  ...toSlideSummary(row),
  description: row.description,
  createdAt: row.createdAt.toISOString(),
  fileUrl: `/api/v1/slides/${row.id}/file`,
});

export const listSlidePage = async (
  where: Prisma.SlideWhereInput,
  { limit, after }: { limit: number; after?: string },
  me: string,
) => {
  // どの一覧でも、me に見えないスライドは出さない
  const scoped: Prisma.SlideWhereInput = { AND: [where, visibleTo(me)] };
  const total = after ? undefined : await db.slide.count({ where: scoped });
  const rows = await db.slide.findMany({
    where: after ? { AND: [scoped, { id: { lt: after } }] } : scoped,
    orderBy: { id: "desc" },
    take: limit + 1,
    select: summarySelect(me),
  });

  const page = rows.slice(0, limit);
  const nextCursor = rows.length > limit ? (page.at(-1)?.id ?? null) : null;
  return {
    items: page.map(toSlideSummary),
    nextCursor,
    total,
  };
};
