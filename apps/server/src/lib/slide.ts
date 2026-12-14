import { db } from "./db.ts";
import { UlidSchema } from "../schema.ts";
import type { Prisma } from "../generated/prisma/client.ts";
export const slideExists = async (slideId: string) =>
  UlidSchema.safeParse(slideId).success && (await db.slide.count({ where: { id: slideId } })) > 0;

export const summarySelect = (me: string) =>
  ({
    id: true,
    title: true,
    uploadedBy: true,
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
  const total = after ? undefined : await db.slide.count({ where });
  const rows = await db.slide.findMany({
    where: after ? { AND: [where, { id: { lt: after } }] } : where,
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
