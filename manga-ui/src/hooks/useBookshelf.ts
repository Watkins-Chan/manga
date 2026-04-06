import { useState, useCallback } from "react";

const STORAGE_KEY = "manga-bookshelf";
const CATEGORY_KEY = "manga-categories";
const HISTORY_KEY = "manga-history";
const BOOKMARK_KEY = "manga-bookmarks";

export type LibraryCategory = "reading" | "plan_to_read" | "completed" | "on_hold" | "dropped" | "favorites" | "following";

export interface ReadingHistoryEntry {
  mangaId: string;
  chapterId: string;
  chapterNumber: number;
  timestamp: number;
}

export interface BookmarkEntry {
  mangaId: string;
  chapterId: string;
  chapterNumber: number;
  page?: number;
  timestamp: number;
  note?: string;
}

interface CategoryMap {
  [mangaId: string]: LibraryCategory;
}

const getStored = <T>(key: string, fallback: T): T => {
  try { return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback)); } catch { return fallback; }
};

export const useBookshelf = () => {
  const [bookshelf, setBookshelf] = useState<string[]>(() => getStored(STORAGE_KEY, []));
  const [categories, setCategories] = useState<CategoryMap>(() => getStored(CATEGORY_KEY, {}));
  const [history, setHistory] = useState<ReadingHistoryEntry[]>(() => getStored(HISTORY_KEY, []));
  const [bookmarks, setBookmarks] = useState<BookmarkEntry[]>(() => getStored(BOOKMARK_KEY, []));

  const toggle = useCallback((mangaId: string) => {
    setBookshelf((prev) => {
      const next = prev.includes(mangaId) ? prev.filter((id) => id !== mangaId) : [...prev, mangaId];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const setCategory = useCallback((mangaId: string, category: LibraryCategory) => {
    setCategories((prev) => {
      const next = { ...prev, [mangaId]: category };
      localStorage.setItem(CATEGORY_KEY, JSON.stringify(next));
      return next;
    });
    setBookshelf((prev) => {
      if (!prev.includes(mangaId)) {
        const next = [...prev, mangaId];
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        return next;
      }
      return prev;
    });
  }, []);

  const getCategory = useCallback(
    (mangaId: string): LibraryCategory => categories[mangaId] || "reading",
    [categories]
  );

  const isFollowing = useCallback(
    (mangaId: string) => bookshelf.includes(mangaId),
    [bookshelf]
  );

  const addHistory = useCallback((mangaId: string, chapterId: string, chapterNumber: number) => {
    setHistory(prev => {
      const filtered = prev.filter(h => !(h.mangaId === mangaId && h.chapterId === chapterId));
      const next = [{ mangaId, chapterId, chapterNumber, timestamp: Date.now() }, ...filtered].slice(0, 100);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const getLastRead = useCallback((mangaId: string): ReadingHistoryEntry | undefined => {
    return history.find(h => h.mangaId === mangaId);
  }, [history]);

  const addBookmark = useCallback((entry: Omit<BookmarkEntry, "timestamp">) => {
    setBookmarks(prev => {
      const next = [{ ...entry, timestamp: Date.now() }, ...prev].slice(0, 200);
      localStorage.setItem(BOOKMARK_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const removeBookmark = useCallback((mangaId: string, chapterId: string) => {
    setBookmarks(prev => {
      const next = prev.filter(b => !(b.mangaId === mangaId && b.chapterId === chapterId));
      localStorage.setItem(BOOKMARK_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  return {
    bookshelf, toggle, isFollowing,
    setCategory, getCategory, categories,
    history, addHistory, getLastRead,
    bookmarks, addBookmark, removeBookmark,
  };
};
