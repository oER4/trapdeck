import { useInfiniteQuery, keepPreviousData, useQuery } from "@tanstack/react-query";
import { client } from "api";

type ListParams = {
  q?: string;
  tag?: string;
  uploadedBy?: string;
};

export const useSlideList = (params: ListParams) =>
  useInfiniteQuery({
    queryKey: ["slides", "list", params],
    queryFn: async ({ pageParam }) => {
      const { data, error } = await client.GET("/slides", {
        params: { query: { ...params, after: pageParam } },
      });
      if (error) throw error;
      return data;
    },
    placeholderData: keepPreviousData,
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });

export function useSlide(id: string) {
  return useQuery({
    queryKey: ["slides", "detail", id],
    queryFn: async () => {
      const { data, error } = await client.GET("/slides/{slideId}", {
        params: { path: { slideId: id } },
      });
      if (error) throw error;
      return data;
    },
  });
}
