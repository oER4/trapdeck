import { useQuery } from "@tanstack/react-query";
import { client } from "api";
import { keepPreviousData } from "@tanstack/react-query";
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
export const useTagSuggestions = (q: string) =>
  useQuery({
    queryKey: ["tags", "suggest", q],
    queryFn: async () => {
      const { data, error } = await client.GET("/tags", { params: { query: { q, limit: 10 } } });
      if (error) throw error;
      return data;
    },
    enabled: q.trim().length > 0,
    placeholderData: keepPreviousData,
  });
