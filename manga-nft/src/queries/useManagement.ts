import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { AdminTaxonomyKind } from "@/types/api";

export function useStudioDashboard(token: string | null) {
  return useQuery({
    queryKey: ["studio-dashboard", token],
    queryFn: () => api.getStudioDashboard(token || ""),
    enabled: !!token,
  });
}

export function useStudioMangas(token: string | null, query = "") {
  return useQuery({
    queryKey: ["studio-mangas", token, query],
    queryFn: () => api.getStudioMangas(token || "", query),
    enabled: !!token,
  });
}

export function useStudioChapters(token: string | null, mangaId: string) {
  return useQuery({
    queryKey: ["studio-chapters", token, mangaId],
    queryFn: () => api.getStudioChapters(token || "", mangaId),
    enabled: !!token && !!mangaId,
  });
}

export function useStudioChapterJobs(token: string | null, mangaId: string, limit = 8) {
  return useQuery({
    queryKey: ["studio-chapter-jobs", token, mangaId, limit],
    queryFn: () => api.getStudioChapterJobs(token || "", mangaId, limit),
    enabled: !!token,
    refetchInterval: 3000,
  });
}

export function useAdminDashboard(token: string | null) {
  return useQuery({
    queryKey: ["admin-dashboard", token],
    queryFn: () => api.getAdminDashboard(token || ""),
    enabled: !!token,
  });
}

export function useAdminPresence(token: string | null, minutes = 3) {
  return useQuery({
    queryKey: ["admin-presence", token, minutes],
    queryFn: () => api.getAdminPresence(token || "", minutes),
    enabled: !!token,
    refetchInterval: 10_000,
  });
}

export function useAdminMangas(token: string | null, query = "") {
  return useQuery({
    queryKey: ["admin-mangas", token, query],
    queryFn: () => api.getAdminMangas(token || "", query),
    enabled: !!token,
  });
}

export function useAdminChapters(
  token: string | null,
  params: { page: number; limit?: number; q?: string; manga?: string }
) {
  const limit = params.limit ?? 25;
  return useQuery({
    queryKey: ["admin-chapters", token, params.page, limit, params.q ?? "", params.manga ?? ""],
    queryFn: () =>
      api.getAdminChapters(token || "", {
        page: params.page,
        limit,
        q: params.q,
        manga: params.manga,
      }),
    enabled: !!token,
    placeholderData: (prev) => prev,
  });
}

export function useAdminChapterDelete(token: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ mangaSlug, chapterId }: { mangaSlug: string; chapterId: string }) =>
      api.deleteStudioChapter(token || "", mangaSlug, chapterId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-chapters"] });
      queryClient.invalidateQueries({ queryKey: ["studio-chapters"] });
      queryClient.invalidateQueries({ queryKey: ["admin-mangas"] });
      queryClient.invalidateQueries({ queryKey: ["studio-mangas"] });
    },
  });
}

export function useAdminUsers(token: string | null, query = "") {
  return useQuery({
    queryKey: ["admin-users", token, query],
    queryFn: () => api.getAdminUsers(token || "", query),
    enabled: !!token,
  });
}

export function useStudioMangaMutations(token: string | null) {
  const queryClient = useQueryClient();

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["studio-mangas"] });
    queryClient.invalidateQueries({ queryKey: ["studio-dashboard"] });
    queryClient.invalidateQueries({ queryKey: ["admin-mangas"] });
    queryClient.invalidateQueries({ queryKey: ["mangas"] });
  };

  const createManga = useMutation({
    mutationFn: (payload: Record<string, unknown>) => api.createStudioManga(token || "", payload),
    onSuccess: invalidate,
  });

  const updateManga = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Record<string, unknown> }) => api.updateStudioManga(token || "", id, payload),
    onSuccess: invalidate,
  });

  const deleteManga = useMutation({
    mutationFn: (id: string) => api.deleteStudioManga(token || "", id),
    onSuccess: invalidate,
  });

  return { createManga, updateManga, deleteManga };
}

export function useStudioChapterMutations(token: string | null, mangaId: string) {
  const queryClient = useQueryClient();

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["studio-chapters", token, mangaId] });
    queryClient.invalidateQueries({ queryKey: ["studio-mangas"] });
    queryClient.invalidateQueries({ queryKey: ["studio-dashboard"] });
  };

  const createChapter = useMutation({
    mutationFn: (payload: Record<string, unknown>) => api.createStudioChapter(token || "", mangaId, payload),
    onSuccess: invalidate,
  });

  const updateChapter = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Record<string, unknown> }) =>
      api.updateStudioChapter(token || "", mangaId, id, payload),
    onSuccess: invalidate,
  });

  const deleteChapter = useMutation({
    mutationFn: (chapterId: string) => api.deleteStudioChapter(token || "", mangaId, chapterId),
    onSuccess: invalidate,
  });

  return { createChapter, updateChapter, deleteChapter };
}

export function useAdminUserMutations(token: string | null) {
  const queryClient = useQueryClient();

  const updateUser = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Record<string, unknown> }) => api.updateAdminUser(token || "", id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    },
  });

  const createUser = useMutation({
    mutationFn: (payload: { name: string; email: string; password: string; role?: string }) =>
      api.createAdminUser(token || "", payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    },
  });

  return { updateUser, createUser };
}

export function useAdminTaxonomies(token: string | null, kind: AdminTaxonomyKind) {
  return useQuery({
    queryKey: ["admin-taxonomies", token, kind],
    queryFn: () => api.getAdminTaxonomies(token || "", kind),
    enabled: !!token,
  });
}

export function useAdminTaxonomyMutations(token: string | null, kind: AdminTaxonomyKind) {
  const queryClient = useQueryClient();

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-taxonomies", token, kind] });
    if (kind === "genre") {
      queryClient.invalidateQueries({ queryKey: ["genres"] });
    }
  };

  const createTaxonomy = useMutation({
    mutationFn: (name: string) =>
      api.createAdminTaxonomy(token || "", { kind, name }),
    onSuccess: invalidate,
  });

  const updateTaxonomy = useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) =>
      api.updateAdminTaxonomy(token || "", id, { name }),
    onSuccess: invalidate,
  });

  const deleteTaxonomy = useMutation({
    mutationFn: (id: string) => api.deleteAdminTaxonomy(token || "", id),
    onSuccess: invalidate,
  });

  const renameTaxonomyValue = useMutation({
    mutationFn: ({ oldName, newName }: { oldName: string; newName: string }) =>
      api.renameAdminTaxonomyValue(token || "", { kind, oldName, newName }),
    onSuccess: invalidate,
  });

  const deleteTaxonomyByValue = useMutation({
    mutationFn: (name: string) =>
      api.deleteAdminTaxonomyByValue(token || "", { kind, name }),
    onSuccess: invalidate,
  });

  return {
    createTaxonomy,
    updateTaxonomy,
    deleteTaxonomy,
    renameTaxonomyValue,
    deleteTaxonomyByValue,
  };
}
