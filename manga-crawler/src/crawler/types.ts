export type MangaListItem = {
    title: string;
    url: string;
    cover?: string;
    views?: number;
    likes?: number;
    latestChapters?: {
        title: string;
        url: string;
    }[];
};

export type MangaChapter = {
    title: string;
    number?: number;
    url: string;
    updatedAt?: string;
};

export type MangaDetail = {
    title: string;
    slug: string;
    cover?: string;
    description: string;
    genres: string[];
    author: string;
    status: string;
    views?: number;
    likes?: number;
    followers?: number;
    totalChapters: number;
    chapters: MangaChapter[];
};

export type ChapterDetail = {
    title: string;
    mangaTitle?: string;
    chapterTitle?: string;
    updatedAt?: string;
    prevChapterUrl?: string;
    nextChapterUrl?: string;
    pages: string[];
};

export type FullMangaResult = MangaDetail & {
    url?: string;
    chapters: Array<
        MangaChapter & {
            pages: string[];
            pageCount: number;
            error?: string;
        }
    >;
};