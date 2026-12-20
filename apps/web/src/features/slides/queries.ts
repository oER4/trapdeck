import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { client, type components } from "api";

type ListParams = {
  q?: string;
  tag?: string;
  uploadedBy?: string;
};
type CreateSlideInput = {
  file: File;
  title: string;
  description: string;
  tags: string[];
  visibility: components["schemas"]["Visibility"];
};
type UpdateSlideInput = {
  title?: string;
  description?: string;
  tags?: string[];
  visibility?: components["schemas"]["Visibility"];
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
    mutationFn: async (body: UpdateSlideInput) => {
      const { data, error } = await client.PATCH("/slides/{slideId}", {
        params: { path: { slideId } },
        body,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (data, body) => {
      queryClient.setQueryData(["slides", "detail", slideId], data);
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: ["slides", "list"] }),
        // 公開範囲やタグを変えると、ブックマーク一覧のカードやタグの件数も変わる
        ...(body.visibility || body.tags
          ? [
              queryClient.invalidateQueries({ queryKey: ["bookmarks"] }),
              queryClient.invalidateQueries({ queryKey: ["tags"] }),
            ]
          : []),
      ]);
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
export const useCreateSlide = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ file, title, description, tags, visibility }: CreateSlideInput) => {
      const form = new FormData();
      form.append("file", file);
      form.append("title", title);
      form.append("description", description);
      for (const tag of tags) form.append("tags", tag);
      form.append("visibility", visibility);
      const { data, error } = await client.POST("/slides", {
        body: form as never,
        bodySerializer: (body) => body as unknown as FormData,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["slides"] }),
        queryClient.invalidateQueries({ queryKey: ["tags"] }),
      ]),
  });
};
