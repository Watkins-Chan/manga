import type {
  ApiChapterResponse,
  AdminChaptersResponse,
  AdminDashboardResponse,
  AdminPresenceResponse,
  AdminTaxonomyKind,
  AdminTaxonomyRow,
  AdminUserRow,
  ApiLatestUpdate,
  ApiMangaDetail,
  ApiMangasResponse,
  ApiMangaSummary,
  AuthResponse,
  AuthUser,
  CatalogFilters,
  StudioDashboardResponse,
  StudioChaptersResponse,
  StudioChapterJobResponse,
  StudioChapterJobsResponse,
  StudioChapterMutationResponse,
  StudioChapterRow,
  StudioMangaRow,
} from "@/types/api";

/**
 * Mặc định `/api` (cùng origin): dev dùng proxy Vite, prod dùng reverse proxy (nginx).
 * Chỉ set VITE_API_URL khi cần trỏ thẳng tới backend (ví dụ không dùng proxy).
 */
const rawApiBase = import.meta.env.VITE_API_URL as string | undefined;
const API =
  rawApiBase !== undefined && String(rawApiBase).trim() !== "" ? String(rawApiBase).replace(/\/$/, "") : "/api";

const API_ORIGIN = /^https?:\/\//i.test(API)
  ? API.replace(/\/api\/?$/, "")
  : typeof window !== "undefined"
    ? window.location.origin
    : "";

function toAbsoluteAssetUrl(url: string) {
  if (!url) return url;
  if (/^https?:\/\//i.test(url) || url.startsWith("data:") || url.startsWith("blob:")) {
    return url;
  }
  return `${API_ORIGIN}${url.startsWith("/") ? url : `/${url}`}`;
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const isFormData = typeof FormData !== "undefined" && options?.body instanceof FormData;
  const { headers: passedHeaders, ...rest } = options || {};
  const headers = new Headers(passedHeaders);
  if (!isFormData && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const res = await fetch(`${API}${path}`, {
    ...rest,
    headers,
  });

  if (!res.ok) {
    let message = `Request failed: ${res.status}`;

    try {
      const data = await res.json();
      if (data?.message) {
        message = data.message;
      }
    } catch {
      // Keep the fallback status-based message.
    }

    throw new Error(message);
  }

  return res.json() as Promise<T>;
}

export const api = {
  getMangas: (page = 1, limit = 24, filters: Omit<CatalogFilters, "page" | "limit"> = {}) => {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });

    if (filters.query) {
      params.set("q", filters.query);
    }

    if (filters.genre) {
      params.set("genre", filters.genre);
    }

    if (filters.status) {
      params.set("status", filters.status);
    }

    if (filters.sort) {
      params.set("sort", filters.sort);
    }

    return request<ApiMangasResponse>(`/mangas?${params.toString()}`);
  },

  getAllMangas: async (limit = 120) => {
    const firstPage = await request<ApiMangasResponse>(`/mangas?page=1&limit=${limit}`);

    if (firstPage.total <= firstPage.items.length) {
      return firstPage.items;
    }

    const totalPages = Math.ceil(firstPage.total / limit);
    const rest = await Promise.all(
      Array.from({ length: totalPages - 1 }, (_, index) =>
        request<ApiMangasResponse>(`/mangas?page=${index + 2}&limit=${limit}`)
      )
    );

    return [firstPage, ...rest].flatMap((page) => page.items);
  },

  getMangasTrending: async () => {
    const data = await request<{ data: ApiMangaSummary[] }>("/mangas-trending");
    return data.data;
  },

  getMangasTopRated: async () => {
    const data = await request<{ data: ApiMangaSummary[] }>("/mangas-top-rate");
    return data.data;
  },

  getManga: (slug: string) => request<ApiMangaDetail>(`/mangas/${slug}`),

  getGenres: () => request<string[]>("/genres"),

  getChapter: async (id: string) => {
    const data = await request<ApiChapterResponse>(`/chapters/${id}`);
    return {
      ...data,
      pages: data.pages.map(toAbsoluteAssetUrl),
    };
  },

  getLatestUpdates: async (limit = 18) => {
    const data = await request<{ data: ApiLatestUpdate[] }>(`/latest-updates?limit=${limit}`);
    return data.data;
  },

  getMangasAutocomplete: async (query: string, limit = 8) => {
    const params = new URLSearchParams({
      q: query,
      limit: String(limit),
    });

    const data = await request<{ data: ApiMangaSummary[] }>(`/mangas-autocomplete?${params.toString()}`);
    return data.data;
  },

  login: (email: string, password: string) =>
    request<AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  register: (name: string, email: string, password: string, role: string) =>
    request<AuthResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password, role }),
    }),

  logout: (token: string) =>
    request<{ success: boolean; message: string }>("/auth/logout", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }),

  getMe: (token: string) =>
    request<{ user: AuthUser }>("/auth/me", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }),

  postPresence: (body: {
    path: string;
    title?: string;
    token?: string | null;
    anonymousId?: string | null;
  }) => {
    const headers: HeadersInit = {};
    if (body.token) {
      headers.Authorization = `Bearer ${body.token}`;
    }
    return request<{ ok: boolean }>("/presence", {
      method: "POST",
      headers,
      body: JSON.stringify({
        path: body.path,
        title: body.title,
        anonymousId: body.anonymousId ?? undefined,
      }),
    });
  },

  getAdminPresence: (token: string, minutes?: number) =>
    request<AdminPresenceResponse>(
      `/admin/presence${minutes != null ? `?minutes=${encodeURIComponent(String(minutes))}` : ""}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    ),

  getStudioDashboard: (token: string) =>
    request<StudioDashboardResponse>("/studio/dashboard", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }),

  getStudioMangas: (token: string, query?: string) =>
    request<{ items: StudioMangaRow[] }>(`/studio/mangas${query ? `?q=${encodeURIComponent(query)}` : ""}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }),

  getStudioChapters: (token: string, mangaId: string) =>
    request<StudioChaptersResponse>(`/studio/mangas/${mangaId}/chapters`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }),

  getStudioChapterJob: (token: string, jobId: string) =>
    request<StudioChapterJobResponse>(`/studio/chapter-jobs/${jobId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }),

  getStudioChapterJobs: (token: string, mangaId?: string, limit = 8) => {
    const params = new URLSearchParams({ limit: String(limit) });
    if (mangaId) params.set("mangaId", mangaId);
    return request<StudioChapterJobsResponse>(`/studio/chapter-jobs?${params.toString()}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  },

  getAdminDashboard: (token: string) =>
    request<AdminDashboardResponse>("/admin/dashboard", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }),

  getAdminMangas: (token: string, query?: string) =>
    request<{ items: StudioMangaRow[] }>(`/admin/mangas${query ? `?q=${encodeURIComponent(query)}` : ""}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }),

  getAdminChapters: (
    token: string,
    params: { page?: number; limit?: number; q?: string; manga?: string } = {}
  ) => {
    const sp = new URLSearchParams();
    sp.set("page", String(params.page ?? 1));
    sp.set("limit", String(params.limit ?? 25));
    if (params.q?.trim()) sp.set("q", params.q.trim());
    if (params.manga?.trim()) sp.set("manga", params.manga.trim());
    return request<AdminChaptersResponse>(`/admin/chapters?${sp.toString()}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  },

  getAdminUsers: (token: string, query?: string) =>
    request<{ items: AdminUserRow[] }>(`/admin/users${query ? `?q=${encodeURIComponent(query)}` : ""}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }),

  createStudioManga: (token: string, payload: Record<string, unknown>) =>
    request<{ item: StudioMangaRow }>("/studio/mangas", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    }),

  updateStudioManga: (token: string, id: string, payload: Record<string, unknown>) =>
    request<{ item: StudioMangaRow }>(`/studio/mangas/${id}`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    }),

  deleteStudioManga: (token: string, id: string) =>
    request<{ success: boolean }>(`/studio/mangas/${id}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }),

  createStudioChapter: (token: string, mangaId: string, payload: Record<string, unknown> | FormData) =>
    request<StudioChapterMutationResponse>(`/studio/mangas/${mangaId}/chapters`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: payload instanceof FormData ? payload : JSON.stringify(payload),
    }),

  updateStudioChapter: (token: string, mangaId: string, chapterId: string, payload: Record<string, unknown> | FormData) =>
    request<StudioChapterMutationResponse>(`/studio/mangas/${mangaId}/chapters/${chapterId}`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: payload instanceof FormData ? payload : JSON.stringify(payload),
    }),

  deleteStudioChapter: (token: string, mangaId: string, chapterId: string) =>
    request<{ success: boolean }>(`/studio/mangas/${mangaId}/chapters/${chapterId}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }),

  updateAdminUser: (token: string, id: string, payload: Record<string, unknown>) =>
    request<{ item: AdminUserRow }>(`/admin/users/${id}`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    }),

  createAdminUser: (
    token: string,
    payload: { name: string; email: string; password: string; role?: string }
  ) =>
    request<{ item: AdminUserRow }>("/admin/users", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    }),

  getAdminTaxonomies: (token: string, kind: AdminTaxonomyKind) =>
    request<{ items: AdminTaxonomyRow[] }>(
      `/admin/taxonomies?type=${encodeURIComponent(kind)}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    ),

  createAdminTaxonomy: (token: string, payload: { kind: AdminTaxonomyKind; name: string }) =>
    request<{ item: AdminTaxonomyRow }>("/admin/taxonomies", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    }),

  updateAdminTaxonomy: (token: string, id: string, payload: { name: string }) =>
    request<{ item: AdminTaxonomyRow }>(`/admin/taxonomies/${id}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    }),

  deleteAdminTaxonomy: (token: string, id: string) =>
    request<{ success: boolean }>(`/admin/taxonomies/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    }),

  renameAdminTaxonomyValue: (
    token: string,
    payload: { kind: AdminTaxonomyKind; oldName: string; newName: string }
  ) =>
    request<{ item: AdminTaxonomyRow }>("/admin/taxonomies/rename-value", {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    }),

  deleteAdminTaxonomyByValue: (token: string, payload: { kind: AdminTaxonomyKind; name: string }) =>
    request<{ success: boolean }>("/admin/taxonomies/delete-by-value", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    }),
};