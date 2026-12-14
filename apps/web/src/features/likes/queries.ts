import { useMutation, useQueryClient } from "@tanstack/react-query";
import { client } from "api";

export const useToggleLike = (slideId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["like", slideId],
    mutationFn: async (liked: boolean) => {
      const { data, error } = liked
        ? await client.PUT("/slides/{slideId}/like", { params: { path: { slideId } } })
        : await client.DELETE("/slides/{slideId}/like", { params: { path: { slideId } } });
      if (error) throw error;
      return data;
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["slides"] }),
  });
};
