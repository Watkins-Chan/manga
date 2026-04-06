import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { signedAssetQueryOptions } from "@/queries/signedUrlQueryOptions";

export function useChapter(chapterId: string) {
  return useQuery({
    queryKey: ["chapter", chapterId],
    queryFn: () => api.getChapter(chapterId),
    enabled: !!chapterId,
    ...signedAssetQueryOptions,
  });
}
