import type {
  ApiChapterSummary,
  ApiMangaDetail,
  ApiMangaSummary,
  AppChapter,
  AppManga,
} from "@/types/api";

const FALLBACK_DATE = new Date(0).toISOString();

function toIsoDate(value?: string) {
  if (!value) {
    return FALLBACK_DATE;
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? FALLBACK_DATE : date.toISOString();
}

function deriveYear(value?: string) {
  const date = value ? new Date(value) : undefined;
  return date && !Number.isNaN(date.getTime()) ? date.getFullYear() : new Date().getFullYear();
}

export function normalizeChapter(chapter: ApiChapterSummary): AppChapter {
  const publishedAt = toIsoDate(chapter.updatedAt || chapter.createdAt);

  return {
    _id: chapter._id,
    id: chapter._id,
    number: chapter.number,
    title: chapter.title || `Chapter ${chapter.number}`,
    publishedAt,
  };
}

const EPOCH_MS = 0;

export function chapterSortKey(ch: AppChapter): number {
  if (Number.isFinite(ch.number)) {
    return ch.number;
  }
  const folded = ch.title
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  const m =
    folded.match(/chapter\s*([0-9]+(?:\.[0-9]+)?)/i) ||
    folded.match(/chuong\s*([0-9]+(?:\.[0-9]+)?)/i) ||
    folded.match(/ch\.?\s*([0-9]+(?:\.[0-9]+)?)/i);
  const n = m ? Number(m[1]) : NaN;
  return Number.isFinite(n) ? n : -Infinity;
}

/** `oldestFirst`: true = Chương 1… trước; false = chương mới nhất trước (mặc định UI). */
export function sortAppChapters(chapters: AppChapter[], oldestFirst: boolean): AppChapter[] {
  return [...chapters].sort((a, b) => {
    const na = chapterSortKey(a);
    const nb = chapterSortKey(b);
    if (na !== nb) {
      return oldestFirst ? na - nb : nb - na;
    }
    const ta = new Date(a.publishedAt).getTime();
    const tb = new Date(b.publishedAt).getTime();
    const da = ta === EPOCH_MS ? 0 : ta;
    const db = tb === EPOCH_MS ? 0 : tb;
    if (da !== db) {
      return oldestFirst ? da - db : db - da;
    }
    return a.id.localeCompare(b.id);
  });
}

export function normalizeManga(manga: ApiMangaSummary | ApiMangaDetail): AppManga {
  const updatedAt = toIsoDate(manga.updatedAt || manga.createdAt);
  const detail = manga as ApiMangaDetail;
  const rawChapters = Array.isArray(detail.chapters) ? detail.chapters.map(normalizeChapter) : [];
  const chapters = sortAppChapters(rawChapters, false);

  const relatedRaw = detail.related;
  const related =
    Array.isArray(relatedRaw) && relatedRaw.length > 0
      ? relatedRaw.map((s) => normalizeManga({ ...s, chapters: [] } as ApiMangaDetail))
      : undefined;

  return {
    _id: manga._id,
    id: manga.slug,
    slug: manga.slug,
    title: manga.title,
    altTitles: [],
    author: manga.author || "Unknown",
    artist: manga.author || "Unknown",
    publisher: "Unknown",
    cover: manga.cover,
    genres: manga.genres || [],
    tags: [],
    status: manga.status || "Ongoing",
    type: "Manga",
    demographic: "None",
    contentRating: "Safe",
    description: manga.description || "Chưa có mô tả.",
    rating: 0,
    views: manga.views || 0,
    likes: manga.likes || 0,
    chapters,
    updatedAt,
    year: deriveYear(updatedAt),
    followers: manga.followers || 0,
    country: "Unknown",
    ...(related ? { related } : {}),
  };
}
