import { api } from "@/lib/api";
import { queryClient } from "@/providers/ReactQueryProvider";

export function preloadMangaDetailRoute() {
  return import("@/pages/MangaDetail");
}

export function preloadReaderRoute() {
  return import("@/pages/Reader");
}

export async function prefetchMangaDetail(slug: string) {
  if (!slug) {
    return;
  }

  preloadMangaDetailRoute();

  await queryClient.prefetchQuery({
    queryKey: ["manga", slug],
    queryFn: () => api.getManga(slug),
    staleTime: 1000 * 60,
  });
}
