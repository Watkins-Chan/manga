import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { normalizeManga } from "@/lib/manga";
import { signedAssetQueryOptions } from "@/queries/signedUrlQueryOptions";

export function useManga(slug: string) {
  return useQuery({
    queryKey: ["manga", slug],
    queryFn: () => api.getManga(slug),
    select: normalizeManga,
    enabled: !!slug,
    ...signedAssetQueryOptions,
  });
}