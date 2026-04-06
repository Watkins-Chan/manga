import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { normalizeManga } from "@/lib/manga";

export function useAutocomplete(query: string, limit = 8) {
  return useQuery({
    queryKey: ["mangas-autocomplete", query, limit],
    queryFn: () => api.getMangasAutocomplete(query, limit),
    select: (items) => items.map(normalizeManga),
    enabled: query.trim().length >= 2,
    staleTime: 1000 * 30,
  });
}
