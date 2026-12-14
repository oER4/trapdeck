import { useEffect, useRef } from "react";
import { useWindowVirtualizer } from "@tanstack/react-virtual";
import type { components } from "api";
import { SlideCard } from "./SlideCard.tsx";
import { Button } from "@mantine/core";
type SlideSummary = components["schemas"]["SlideSummary"];
type Props = {
  slides: SlideSummary[];
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => void;
  autoLoad: boolean;
};

const COLUMNS = 3;

export function SlideGrid({
  slides,
  hasNextPage,
  isFetchingNextPage,
  fetchNextPage,
  autoLoad,
}: Props) {
  const rows: SlideSummary[][] = Array.from(
    {
      length: Math.ceil(slides.length / COLUMNS),
    },
    (_, i) => slides.slice(i * COLUMNS, (i + 1) * COLUMNS),
  );

  const listRef = useRef<HTMLDivElement>(null);

  const virtualizer = useWindowVirtualizer({
    count: rows.length,
    estimateSize: () => 360,
    overscan: 2,
    scrollMargin: listRef.current?.offsetTop ?? 0,
  });
  const items = virtualizer.getVirtualItems();

  // ③ 最後の行が見えたら続きを読む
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
            className="absolute inset-x-0 top-0 grid grid-cols-3 gap-6 pb-6"
            style={{ transform: `translateY(${item.start - virtualizer.options.scrollMargin}px)` }}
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
