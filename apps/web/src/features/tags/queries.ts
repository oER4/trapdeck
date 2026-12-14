import { useQuery } from "@tanstack/react-query";
import { client } from "api";

export const usePopularTags = () =>
  useQuery({
    queryKey: ["tags", "popular"],
    queryFn: async () => {
      const { data, error } = await client.GET("/tags", {
        params: { query: { limit: 20 } },
      });
      if (error) throw error;
      return data;
    },
  });
