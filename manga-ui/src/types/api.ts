export interface ApiMangaSummary {
  _id: string;
  title: string;
  slug: string;
  cover: string;
  description?: string;
  genres?: string[];
  author?: string;
  status?: string;
  views: number;
  likes?: number;
  followers?: number;
  createdAt?: string;
  updatedAt?: string;
  /** Lần crawl/sync gần nhất (server). */
  lastCrawledAt?: string;
}

export interface ApiMangasResponse {
  page: number;
  limit: number;
  total: number;
  items: ApiMangaSummary[];
}

export interface ApiChapterSummary {
  _id: string;
  title: string;
  number: number;
  createdAt?: string;
  updatedAt?: string;
  /** Nhãn từ site (vd: "2 ngày trước"). */
  sourceUpdatedLabel?: string | null;
  /** Lần crawl chapter gần nhất (server). */
  lastCrawledAt?: string | null;
}

export interface ApiMangaDetail extends ApiMangaSummary {
  chapters: ApiChapterSummary[];
  /** Gộp trong GET /mangas/:slug để giảm số request XHR trên trang chi tiết */
  related?: ApiMangaSummary[];
}

export interface ApiChapterResponse {
  title: string;
  pages: string[];
  sourceUpdatedLabel?: string | null;
  lastCrawledAt?: string | null;
  chapterUpdatedAt?: string | null;
}

export interface ApiLatestUpdate {
  manga: ApiMangaSummary;
  chapter: ApiChapterSummary;
}

export interface ApiAutocompleteResponse {
  data: ApiMangaSummary[];
}

export interface AppChapter {
  _id: string;
  id: string;
  number: number;
  title: string;
  publishedAt: string;
  read?: boolean;
}

export interface AppManga {
  _id: string;
  id: string;
  slug: string;
  title: string;
  altTitles: string[];
  author: string;
  artist: string;
  publisher: string;
  cover: string;
  genres: string[];
  tags: string[];
  status: string;
  type: string;
  demographic: string;
  contentRating: string;
  description: string;
  rating: number;
  views: number;
  likes: number;
  chapters: AppChapter[];
  updatedAt: string;
  year: number;
  followers: number;
  country: string;
  /** Có trên trang chi tiết khi API trả kèm `related` */
  related?: AppManga[];
}

export interface CatalogFilters {
  page?: number;
  limit?: number;
  query?: string;
  genre?: string | null;
  status?: string | null;
  sort?: string;
}

export type UserRole = "guest" | "user" | "creator" | "moderator" | "admin";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Exclude<UserRole, "guest">;
}

export interface AuthResponse {
  user: AuthUser;
  token: string;
}

export interface StudioDashboardResponse {
  stats: {
    totalManga: number;
    totalChapters: number;
    totalViews: number;
    totalFollowers: number;
  };
  recentManga: Array<{
    _id: string;
    title: string;
    slug: string;
    cover: string;
    status: string;
    views: number;
    chapterCount: number;
  }>;
}

export interface StudioMangaRow {
  _id: string;
  title: string;
  slug: string;
  cover: string;
  status: string;
  views: number;
  likes: number;
  followers: number;
  author: string;
  chapterCount: number;
  description?: string;
  genres?: string[];
}

export interface AdminDashboardResponse {
  stats: {
    totalUsers: number;
    totalManga: number;
    totalChapters: number;
    totalReviews: number;
    totalViews: number;
  };
  topManga: Array<{
    _id: string;
    title: string;
    views: number;
  }>;
}

export interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  role: Exclude<UserRole, "guest">;
  createdAt: string;
  isBanned?: boolean;
}

/** Phiên online: tài khoản hoặc khách (UUID trình duyệt). */
export type AdminPresenceKind = "user" | "guest";

export interface AdminPresenceItem {
  kind: AdminPresenceKind;
  userId: string | null;
  guestId: string | null;
  name: string;
  email: string;
  role: string;
  isBanned: boolean;
  path: string;
  title: string;
  lastSeenAt: string;
  userAgent: string;
  ip: string;
}

export interface AdminPresenceResponse {
  items: AdminPresenceItem[];
  onlineWithinMinutes: number;
}

export type AdminTaxonomyKind = "genre" | "tag" | "author" | "artist" | "publisher";

export interface AdminTaxonomyRow {
  /** null = chỉ xuất hiện trên manga, chưa có bản ghi catalog Taxonomy */
  id: string | null;
  name: string;
  usageCount: number;
  implicit?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminChapterMangaSummary {
  id: string;
  title: string;
  slug: string;
  cover: string;
}

export interface AdminChapterRow {
  id: string;
  number: number;
  title: string;
  pageCount: number;
  date: string | null;
  manga: AdminChapterMangaSummary;
}

export interface AdminChaptersResponse {
  page: number;
  limit: number;
  total: number;
  items: AdminChapterRow[];
}

export interface StudioChapterRow {
  id: string;
  number: number;
  title: string;
  pages: number;
  /** ISO hoặc null nếu chapter cũ không có createdAt/updatedAt */
  date: string | null;
  views: number;
  sourceUpdatedLabel?: string | null;
  lastCrawledAt?: string | null;
}

export interface StudioChapterMutationResponse {
  item: StudioChapterRow;
  jobId?: string;
}

export interface StudioChapterJobResponse {
  job: {
    id: string;
    status: "queued" | "processing" | "completed" | "failed";
    progress: number;
    message: string;
    item?: StudioChapterRow;
    error?: string;
  };
}

export interface StudioChapterJobListItem {
  id: string;
  status: "queued" | "processing" | "completed" | "failed";
  progress: number;
  message: string;
  item?: StudioChapterRow;
  error?: string;
  createdAt: string;
}

export interface StudioChapterJobsResponse {
  items: StudioChapterJobListItem[];
}

export interface StudioChaptersResponse {
  manga: {
    id: string;
    title: string;
    slug: string;
  };
  items: StudioChapterRow[];
}
