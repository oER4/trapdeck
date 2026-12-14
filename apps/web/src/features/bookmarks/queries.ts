import { useMutation, useQueryClient } from "@tanstack/react-query";
import { client } from "api";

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
