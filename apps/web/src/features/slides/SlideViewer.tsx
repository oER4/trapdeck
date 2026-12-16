import { useEffect, useState } from "react";
import { Document, Page } from "react-pdf";
import { Button } from "@mantine/core";
import { useElementSize, useFullscreenElement } from "@mantine/hooks";
import "../../lib/pdf.ts";

type Props = {
  fileUrl: string;
};

export function SlideViewer({ fileUrl }: Props) {
  const [page, setPage] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const { ref, width } = useElementSize();
  const { ref: fsRef, toggle, fullscreen } = useFullscreenElement();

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
    <div ref={fsRef}>
      <div ref={ref}>
        <Document file={fileUrl} onLoadSuccess={({ numPages }) => setNumPages(numPages)}>
          {width > 0 && (
            <Page
              pageNumber={page}
              width={width}
              renderTextLayer={false}
              renderAnnotationLayer={false}
            />
          )}
        </Document>
      </div>
      <Button variant="subtle" onClick={toggle}>
        {fullscreen ? "全画面を終了" : "全画面"}
      </Button>
    </div>
  );
}
