import type { components } from "api";
import { ErrorView } from "../../components/ErrorView.tsx";
import { SlideGrid } from "./SlideGrid.tsx";
import { SlideGridSkeleton } from "./SlideGridSkeleton.tsx";

type SlideSummary = components["schemas"]["SlideSummary"];

type Props = {
  query: {
    data?: { pages: { items: SlideSummary[] }[] };
    isPending: boolean;
    isError: boolean;
    hasNextPage: boolean;
    isFetchingNextPage: boolean;
    fetchNextPage: () => void;
    refetch: () => void;
  };
  autoLoad?: boolean;
  emptyText?: string;
};

export function SlideListBody({
  query,
  autoLoad = true,
  emptyText = "見つかりませんでした",
}: Props) {
  const slides = query.data?.pages.flatMap((page) => page.items) ?? [];

  if (query.isPending) return <SlideGridSkeleton />;
  if (query.isError) return <ErrorView onRetry={() => query.refetch()} />;
  if (slides.length === 0) return <p className="py-12 text-center text-fg-muted">{emptyText}</p>;

  return (
    <SlideGrid
      slides={slides}
      hasNextPage={query.hasNextPage}
      isFetchingNextPage={query.isFetchingNextPage}
      fetchNextPage={query.fetchNextPage}
      autoLoad={autoLoad}
    />
  );
}
