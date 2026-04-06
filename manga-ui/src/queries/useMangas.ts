import { useQuery } from "@tanstack/react-query"
import { api } from "../lib/api"
import { normalizeManga } from "@/lib/manga"
import type { CatalogFilters } from "@/types/api"

export function useMangas(page = 1, limit = 10, filters: Omit<CatalogFilters, "page" | "limit"> = {}) {
    return useQuery({
        queryKey: ["mangas", page, limit, filters],
        queryFn: () => api.getMangas(page, limit, filters),
        select: (data) => ({
            ...data,
            items: data.items.map(normalizeManga)
        })
    })

}

export function useMangasTrending() {
    return useQuery({
        queryKey: ["mangas-trending"],
        queryFn: () => api.getMangasTrending(),
        select: (data) => data.map(normalizeManga)
    })
}

export function useMangasTopRated() {
    return useQuery({
        queryKey: ["mangas-top-rated"],
        queryFn: () => api.getMangasTopRated(),
        select: (data) => data.map(normalizeManga)
    })
}