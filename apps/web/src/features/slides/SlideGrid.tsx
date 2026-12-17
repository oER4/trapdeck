import { useEffect, useRef } from "react";
import { useWindowVirtualizer } from "@tanstack/react-virtual";
import type { components } from "api";
import { SlideCard } from "./SlideCard.tsx";
import { Button } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
type SlideSummary = components["schemas"]["SlideSummary"];
type Props = {
  slides: SlideSummary[];
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => void;
  autoLoad: boolean;
};

// 列数は Tailwind の md（48rem）と lg（64rem）に合わせる。
// SlideGridSkeleton の grid-cols-* と同じ区切りにしておくこと
function useColumns() {
  const opts = { getInitialValueInEffect: false };
  const md = useMediaQuery("(min-width: 48rem)", undefined, opts);
  const lg = useMediaQuery("(min-width: 64rem)", undefined, opts);
  return lg ? 3 : md ? 2 : 1;
}

export function SlideGrid({
  slides,
  hasNextPage,
  isFetchingNextPage,
  fetchNextPage,
  autoLoad,
}: Props) {
  const columns = useColumns();
  const rows: SlideSummary[][] = Array.from(
    {
      length: Math.ceil(slides.length / columns),
    },
    (_, i) => slides.slice(i * columns, (i + 1) * columns),
  );

  const listRef = useRef<HTMLDivElement>(null);

  const virtualizer = useWindowVirtualizer({
    count: rows.length,
    estimateSize: () => 360,
    overscan: 2,
    scrollMargin: listRef.current?.offsetTop ?? 0,
  });
  const items = virtualizer.getVirtualItems();

  useEffect(() => {
    const last = items.at(-1);
    if (!last) return;
    if (last.index >= rows.length - 1 && hasNextPage && autoLoad && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [items, rows.length, hasNextPage, isFetchingNextPage, fetchNextPage, autoLoad]);

  return (
    <>
      <div ref={listRef} style={{ height: virtualizer.getTotalSize(), position: "relative" }}>
        {items.map((item) => (
          <div
            key={item.key}
            data-index={item.index}
            ref={virtualizer.measureElement}
            className="absolute inset-x-0 top-0 grid gap-6 pb-6"
            style={{
              gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
              transform: `translateY(${item.start - virtualizer.options.scrollMargin}px)`,
            }}
          >
            {rows[item.index].map((slide) => (
              <SlideCard key={slide.id} slide={slide} />
            ))}
          </div>
        ))}
      </div>
      {!autoLoad && hasNextPage && (
        <Button onClick={() => fetchNextPage()} loading={isFetchingNextPage} fullWidth mt="md">
          もっとみる
        </Button>
      )}
    </>
  );
}
