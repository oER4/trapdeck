import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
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

export const useUpdateSlide = (slideId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: { title?: string; description?: string; tags?: string[] }) => {
      const { data, error } = await client.PATCH("/slides/{slideId}", {
        params: { path: { slideId } },
        body,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(["slides", "detail", slideId], data);
      return queryClient.invalidateQueries({ queryKey: ["slides", "list"] });
    },
  });
};
export const useDeleteSlide = (slideId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { error } = await client.DELETE("/slides/{slideId}", {
        params: { path: { slideId } },
      });
      if (error) throw error;
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["slides"], refetchType: "none" }),
        queryClient.invalidateQueries({ queryKey: ["bookmarks"], refetchType: "none" }),
      ]),
  });
};
