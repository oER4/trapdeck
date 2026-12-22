import { type PointerEvent, type ReactNode, useRef, useState } from "react";

type Props = {
  page: number;
  numPages: number;
  /** ページを選んだとき。ドラッグ中はページが変わるたびに呼ばれる */
  onSeek: (page: number) => void;
  /** ドラッグを始めた・終えたとき（その間は操作バーを出しっぱなしにするため） */
  onDraggingChange?: (dragging: boolean) => void;
  /** カーソルの上に出すサムネイル。react-pdf の Page を渡す想定 */
  renderThumbnail: (page: number) => ReactNode;
  /** サムネイルの幅（px）。高さは中身に合わせる */
  thumbnailWidth: number;
};

/**
 * ページが変わったときに、進み具合の線とつまみをなめらかに動かすための指定。
 * 初めは速く、終わりにかけてゆっくり止まる（ease-out の expo 寄り）。
 * ドラッグ中は指に遅れずついてきてほしいので付けない
 */
export const PROGRESS_EASE = "ease-[cubic-bezier(0.16,1,0.3,1)] duration-500";

/**
 * YouTube のシークバーのような、ページ送りのバー。
 * - ホバーした位置のページのサムネイルとページ番号を出す
 * - クリックでそのページへ、ドラッグでページを送りながら移動する
 */
export function SeekBar({
  page,
  numPages,
  onSeek,
  onDraggingChange,
  renderThumbnail,
  thumbnailWidth,
}: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  // hover: カーソルが指しているページと、バーの左端からの位置（px）
  const [hover, setHover] = useState<{ page: number; x: number; width: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  const pointAt = (e: PointerEvent) => {
    const rect = trackRef.current!.getBoundingClientRect();
    const x = Math.min(Math.max(e.clientX - rect.left, 0), rect.width);
    // 右端ちょうどでも最後のページになるよう、numPages - 1 で頭打ちにする
    const n = Math.min(numPages - 1, Math.floor((x / rect.width) * numPages)) + 1;
    return { page: n, x, width: rect.width };
  };

  const setDrag = (v: boolean) => {
    setDragging(v);
    onDraggingChange?.(v);
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = pointAt(e);
    setHover(p);
    setDrag(true);
    if (p.page !== page) onSeek(p.page);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const p = pointAt(e);
    setHover(p);
    if (dragging && p.page !== page) onSeek(p.page);
  };
  const endDrag = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    e.currentTarget.releasePointerCapture(e.pointerId);
    setDrag(false);
    // タッチではホバーが無いので、指を離したらサムネイルも消す
    if (e.pointerType !== "mouse") setHover(null);
  };

  const shown = hover?.page ?? page;
  const thumbLeft = hover
    ? Math.min(Math.max(hover.x - thumbnailWidth / 2, 0), Math.max(hover.width - thumbnailWidth, 0))
    : 0;

  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={0}
      aria-label="ページ"
      aria-valuemin={1}
      aria-valuemax={numPages}
      aria-valuenow={page}
      aria-valuetext={`${page} / ${numPages} ページ`}
      className="group/seek relative flex h-4 cursor-pointer touch-none items-center focus:outline-none"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onPointerLeave={() => !dragging && setHover(null)}
    >
      {/* 線そのもの。ホバー中とドラッグ中は少し太くする */}
      <div
        className={`relative w-full overflow-hidden rounded-full bg-white/30 transition-[height] ${
          dragging ? "h-1.5" : "h-1 group-hover/seek:h-1.5"
        }`}
      >
        {hover && (
          <div
            className="absolute inset-y-0 left-0 bg-white/40"
            style={{ width: `${(hover.page / numPages) * 100}%` }}
          />
        )}
        <div
          className={`absolute inset-y-0 left-0 bg-accent ${
            dragging ? "" : `transition-[width] ${PROGRESS_EASE}`
          }`}
          style={{ width: `${(page / numPages) * 100}%` }}
        />
      </div>
      {/* 今のページの位置のつまみ */}
      <div
        className={`pointer-events-none absolute size-3 -translate-x-1/2 rounded-full bg-accent ${
          dragging
            ? "scale-100 transition-transform"
            : `scale-0 transition-[left,scale] group-hover/seek:scale-100 ${PROGRESS_EASE}`
        }`}
        style={{ left: `${(page / numPages) * 100}%` }}
      />
      {hover && (
        <div
          className="pointer-events-none absolute bottom-full mb-2 overflow-hidden rounded-md border border-white/60 bg-black shadow-lg"
          style={{ left: thumbLeft, width: thumbnailWidth }}
        >
          {renderThumbnail(shown)}
          <div className="bg-black/70 py-0.5 text-center text-xs text-neutral-50">
            {shown} / {numPages}
          </div>
        </div>
      )}
    </div>
  );
}
