import { useMutation, useQueryClient } from "@tanstack/react-query";
import { client } from "api";
import { useInfiniteQuery } from "@tanstack/react-query";
export const useTogglebookMark = (slideId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["bookmark", slideId],
    mutationFn: async (bookmarked: boolean) => {
      const { data, error } = bookmarked
        ? await client.PUT("/slides/{slideId}/bookmark", { params: { path: { slideId } } })
        : await client.DELETE("/slides/{slideId}/bookmark", { params: { path: { slideId } } });
      if (error) throw error;
      return data;
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["slides"] }),
        queryClient.invalidateQueries({ queryKey: ["bookmarks"] }),
      ]),
  });
};

export const useBookmarkList = () =>
  useInfiniteQuery({
    queryKey: ["bookmarks", "list"],
    queryFn: async ({ pageParam }) => {
      const { data, error } = await client.GET("/bookmarks", {
        params: { query: { after: pageParam } },
      });
      if (error) throw error;
      return data;
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });
