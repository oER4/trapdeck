import { useBookmarkList } from "../features/bookmarks/queries";
import { SlideListBody } from "../features/slides/SlideListBody";
export function Bookmark() {
  const list = useBookmarkList();

  return (
    <div className="mx-auto max-w-[1136px] px-6 py-8">
      <h1 className="mb-6 text-3xl font-bold">ブックマークしたスライド一覧</h1>
      <SlideListBody query={list} emptyText="まだブックマークしていません" />
    </div>
  );
}
