import { useEffect, useState } from "react";
import { Document, Page } from "react-pdf";
import { ActionIcon } from "@mantine/core";
import { useElementSize, useFullscreenElement, useViewportSize } from "@mantine/hooks";
import FullscreenIcon from "~icons/bi/fullscreen";
import FullscreenExitIcon from "~icons/bi/fullscreen-exit";
import "../../lib/pdf.ts";

type Props = {
  fileUrl: string;
};

export function SlideViewer({ fileUrl }: Props) {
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
        <Document file={fileUrl} onLoadSuccess={({ numPages }) => setNumPages(numPages)}>
          {pageWidth > 0 && (
            <>
              <Page
                key={shownPage}
                pageNumber={shownPage}
                width={pageWidth}
                renderTextLayer={false}
                renderAnnotationLayer={false}
                onLoadSuccess={(p) => setRatio(p.originalWidth / p.originalHeight)}
              />
              {page !== shownPage && (
                <Page
                  key={page}
                  pageNumber={page}
                  width={pageWidth}
                  renderTextLayer={false}
                  renderAnnotationLayer={false}
                  className="absolute inset-0 opacity-0"
                  onRenderSuccess={() => setShownPage(page)}
                />
              )}
            </>
          )}
        </Document>
      </div>
      <ActionIcon
        variant="subtle"
        onClick={(e) => {
          e.currentTarget.blur();
          toggle();
        }}
        aria-label={fullscreen ? "全画面を終了" : "全画面"}
      >
        {fullscreen ? <FullscreenExitIcon /> : <FullscreenIcon />}
      </ActionIcon>
    </div>
  );
}
