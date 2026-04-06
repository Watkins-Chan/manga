import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { normalizeChapter, normalizeManga } from "@/lib/manga";
import type { CatalogFilters } from "@/types/api";

export function useCatalogMangas() {
  return useQuery({
    queryKey: ["catalog-mangas"],
    queryFn: () => api.getAllMangas(),
    select: (items) => items.map(normalizeManga),
    staleTime: 1000 * 60 * 5,
  });
}

export function useMangaCatalogPage(filters: CatalogFilters = {}) {
  return useQuery({
    queryKey: ["catalog-page", filters],
    queryFn: () => api.getMangas(filters.page || 1, filters.limit || 24, filters),
    select: (data) => ({
      ...data,
      items: data.items.map(normalizeManga),
    }),
    staleTime: 1000 * 60,
  });
}

export function useLatestUpdates(limit = 18) {
  return useQuery({
    queryKey: ["latest-updates", limit],
    queryFn: () => api.getLatestUpdates(limit),
    select: (items) =>
      items.map((item) => ({
        manga: normalizeManga(item.manga),
        chapter: normalizeChapter(item.chapter),
      })),
    staleTime: 1000 * 60,
  });
}
