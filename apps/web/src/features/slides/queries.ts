import { useInfiniteQuery, keepPreviousData } from "@tanstack/react-query";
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
