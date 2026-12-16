import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { client } from "api";

const commentsKey = (slideId: string) => ["comments", slideId];

export const useComments = (slideId: string) =>
  useQuery({
    queryKey: commentsKey(slideId),
    queryFn: async () => {
      const { data, error } = await client.GET("/slides/{slideId}/comments", {
        params: { path: { slideId } },
      });
      if (error) throw error;
      return data;
    },
  });

export const useCreateComment = (slideId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: string) => {
      const { data, error } = await client.POST("/slides/{slideId}/comments", {
        params: { path: { slideId } },
        body: { body },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: commentsKey(slideId) }),
  });
};

export const useUpdateComment = (slideId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ commentId, body }: { commentId: string; body: string }) => {
      const { data, error } = await client.PATCH("/slides/{slideId}/comments/{commentId}", {
        params: { path: { slideId, commentId } },
        body: { body },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: commentsKey(slideId) }),
  });
};

export const useDeleteComment = (slideId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (commentId: string) => {
      const { error } = await client.DELETE("/slides/{slideId}/comments/{commentId}", {
        params: { path: { slideId, commentId } },
      });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: commentsKey(slideId) }),
  });
};
