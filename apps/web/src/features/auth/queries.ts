import { useQuery } from "@tanstack/react-query";
import { client } from "api";

export const useMe = () =>
  useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      const { data, error } = await client.GET("/me");
      if (error) throw error;

      return data;
    },
  });
