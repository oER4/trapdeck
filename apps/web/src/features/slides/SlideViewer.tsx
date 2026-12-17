import { useEffect, useState } from "react";
import { Document, Page } from "react-pdf";
import { ActionIcon, Group, Text } from "@mantine/core";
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
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [numPages]);

  const iconClass = fullscreen
    ? "text-neutral-50 disabled:bg-transparent disabled:opacity-30"
    : "text-fg-secondary disabled:bg-transparent disabled:opacity-30";

  const controls = (
    <Group gap="xs" justify="center" mt="xs">
      <ActionIcon
        variant="subtle"
        className={iconClass}
        onClick={prev}
        disabled={page === 1}
        aria-label="前のページ"
      >
        <ChevronLeftIcon />
      </ActionIcon>
      <Text size="sm" className={fullscreen ? "text-neutral-200" : "text-fg-muted"}>
        {page} / {numPages}
      </Text>
      <ActionIcon
        variant="subtle"
        className={iconClass}
        onClick={next}
        disabled={page === numPages}
        aria-label="次のページ"
      >
        <ChevronRightIcon />
      </ActionIcon>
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
  );

  return (
    <div
      ref={fsRef}
      className={fullscreen ? "flex h-screen flex-col items-center justify-center bg-black" : ""}
    >
      <div
        ref={ref}
        className={fullscreen ? "relative" : "relative mx-auto max-w-[1080px]"}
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
        {numPages > 0 && (
          <div
            className="absolute bottom-0 left-0 h-1 bg-accent"
            style={{ width: `${(page / numPages) * 100}%` }}
          />
        )}
        {fullscreen && (
          <div className="absolute inset-x-0 bottom-3 flex justify-center opacity-0 transition-opacity hover:opacity-100">
            <div className="rounded-md bg-black/60 px-2 py-1">{controls}</div>
          </div>
        )}
      </div>
      {!fullscreen && controls}
    </div>
  );
}
