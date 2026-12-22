import { useEffect, useState } from "react";
import { Document, Page } from "react-pdf";
import { ActionIcon, Group, Text } from "@mantine/core";
import { PROGRESS_EASE, SeekBar } from "./SeekBar.tsx";
import { useElementSize, useFullscreenElement, useViewportSize } from "@mantine/hooks";
import FullscreenIcon from "~icons/bi/fullscreen";
import FullscreenExitIcon from "~icons/bi/fullscreen-exit";
import ChevronLeftIcon from "~icons/akar-icons/chevron-left";
import ChevronRightIcon from "~icons/akar-icons/chevron-right";
import "../../lib/pdf.ts";

type Props = {
  /** PDF の URL。アップロード前のプレビューでは、選んだファイル（File）をそのまま渡す */
  file: string | Blob;
};
const THUMB_WIDTH = 176;
const pdfOptions = {
  cMapUrl: "/cmaps/",
  cMapPacked: true,
  standardFontDataUrl: "/standard_fonts/",
};
export function SlideViewer({ file }: Props) {
  const [page, setPage] = useState(1);
  const [shownPage, setShownPage] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const { ref, width } = useElementSize();
  const { ref: fsRef, toggle, fullscreen } = useFullscreenElement();
  const { width: vw, height: vh } = useViewportSize();
  const [ratio, setRatio] = useState(16 / 9);
  // シークバーをドラッグしている間は、カーソルがスライドの外に出ても操作バーを出しておく
  const [seeking, setSeeking] = useState(false);
  const pageWidth = fullscreen ? Math.min(vw, vh * ratio) : width;
  const prev = () => setPage((p) => Math.max(1, p - 1));
  const next = () => setPage((p) => Math.min(numPages, p + 1));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
      if (e.key === "Home") setPage(1);
      if (e.key === "End" && numPages > 0) setPage(numPages);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [numPages]);

  const iconClass = "text-neutral-50 hover:bg-white/15 disabled:bg-transparent disabled:opacity-30";

  // スライドにカーソルを乗せたときだけ出す操作バー（シークバー・ページ送り・全画面）。
  // タッチ端末にはホバーが無いので、常に出しておく
  const overlay = numPages > 0 && (
    <div
      className={`absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/70 to-transparent px-3 pt-8 pb-1 transition-opacity ${
        seeking
          ? "opacity-100"
          : "opacity-0 group-hover:opacity-100 focus-within:opacity-100 [@media(hover:none)]:opacity-100"
      }`}
    >
      <SeekBar
        page={page}
        numPages={numPages}
        onSeek={setPage}
        onDraggingChange={setSeeking}
        thumbnailWidth={THUMB_WIDTH}
        renderThumbnail={(n) => (
          // 描画が終わるまで高さが 0 にならないよう、比率から高さを決めておく
          <div style={{ height: THUMB_WIDTH / ratio }}>
            <Page
              pageNumber={n}
              width={THUMB_WIDTH}
              renderTextLayer={false}
              renderAnnotationLayer={false}
            />
          </div>
        )}
      />
      <Group justify="space-between" wrap="nowrap">
        <Group gap={4} wrap="nowrap">
          <ActionIcon
            variant="subtle"
            className={iconClass}
            onClick={prev}
            disabled={page === 1}
            aria-label="前のページ"
          >
            <ChevronLeftIcon />
          </ActionIcon>
          <ActionIcon
            variant="subtle"
            className={iconClass}
            onClick={next}
            disabled={page === numPages}
            aria-label="次のページ"
          >
            <ChevronRightIcon />
          </ActionIcon>
          <Text size="sm" className="ml-1 text-neutral-100 tabular-nums">
            {page} / {numPages}
          </Text>
        </Group>
        <ActionIcon
          variant="subtle"
          className={iconClass}
          onClick={(e) => {
            e.currentTarget.blur();
            toggle();
          }}
          aria-label={fullscreen ? "全画面を終了" : "全画面"}
        >
          {fullscreen ? <FullscreenExitIcon /> : <FullscreenIcon />}
        </ActionIcon>
      </Group>
    </div>
  );

  return (
    <div
      ref={fsRef}
      className={fullscreen ? "flex h-screen flex-col items-center justify-center bg-black" : ""}
    >
      <div
        ref={ref}
        className={fullscreen ? "group relative" : "group relative mx-auto max-w-[1080px]"}
        style={fullscreen ? { width: pageWidth } : undefined}
      >
        <Document
          file={file}
          options={pdfOptions}
          onLoadSuccess={({ numPages }) => setNumPages(numPages)}
        >
          {pageWidth > 0 &&
            (page === shownPage ? [shownPage] : [shownPage, page]).map((n) => (
              <div key={n} className={n === shownPage ? undefined : "absolute inset-0 opacity-0"}>
                <Page
                  pageNumber={n}
                  width={pageWidth}
                  renderTextLayer={false}
                  renderAnnotationLayer={false}
                  onLoadSuccess={(p) => setRatio(p.originalWidth / p.originalHeight)}
                  onRenderSuccess={() => setShownPage(n)}
                />
              </div>
            ))}
          {/* サムネイルに Page を使うので、操作バーは Document の中に置く */}
          {overlay}
        </Document>
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          className="absolute inset-y-0 left-0 w-1/2 cursor-pointer focus:outline-none"
          onClick={prev}
        />
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          className="absolute inset-y-0 right-0 w-1/2 cursor-pointer focus:outline-none"
          onClick={next}
        />
        {/* 操作バーを出していないときも、進み具合だけは細い線で見せる（Speaker Deck と同じ） */}
        {numPages > 0 && (
          <div
            className={`pointer-events-none absolute bottom-0 left-0 h-1 bg-accent transition-[width,opacity] group-hover:opacity-0 [@media(hover:none)]:hidden ${PROGRESS_EASE}`}
            style={{ width: `${(page / numPages) * 100}%` }}
          />
        )}
      </div>
    </div>
  );
}
