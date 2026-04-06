import { useParams, Link, useNavigate } from "react-router-dom";
import { useState, useEffect, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, X, List, ZoomIn, ZoomOut, Maximize, Moon, Sun, Palette, BookOpen, Columns, ArrowDown } from "lucide-react";
import { useManga } from "@/queries/useManga";
import { useChapter } from "@/queries/useChapter";
import { useBookshelf } from "@/hooks/useBookshelf";
import { LazyReaderImage } from "@/components/reader/LazyReaderImage";

type ReadingMode = "vertical" | "paged" | "webtoon";
type ReaderTheme = "dark" | "light" | "sepia";

const Reader = () => {
  const { id, chapter } = useParams<{ id: string; chapter: string }>();
  const navigate = useNavigate();
  const { data: manga, isLoading: isLoadingManga } = useManga(id || "");
  const { data: chapterData, isLoading: isLoadingChapter } = useChapter(chapter || "");
  const { addHistory } = useBookshelf();
  const [showControls, setShowControls] = useState(true);
  const [progress, setProgress] = useState(0);
  const [zoom, setZoom] = useState(100);
  const [readerTheme, setReaderTheme] = useState<ReaderTheme>("dark");
  const [showChapterNav, setShowChapterNav] = useState(false);
  const [readingMode, setReadingMode] = useState<ReadingMode>("vertical");
  const [currentPage, setCurrentPage] = useState(0);
  const pages = useMemo(() => chapterData?.pages ?? [], [chapterData?.pages]);
  const totalPages = pages.length;
  const currentChapter = manga?.chapters.find((item) => item.id === chapter || String(item.number) === chapter);
  const chapterIndex = manga?.chapters.findIndex((item) => item.id === chapter || String(item.number) === chapter) ?? -1;

  const handleScroll = useCallback(() => {
    if (readingMode === "paged") return;
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const scrollPercent = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
    setProgress(scrollPercent);
    if (scrollTop > 150) setShowControls(false);
    else setShowControls(true);
  }, [readingMode]);

  useEffect(() => {
    window.addEventListener("scroll", handleScroll);
    window.scrollTo(0, 0);
    setCurrentPage(0);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [handleScroll, chapter]);

  useEffect(() => {
    if (manga && currentChapter) {
      addHistory(manga.slug, currentChapter.id, currentChapter.number);
    }
  }, [addHistory, currentChapter, manga]);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (readingMode === "paged" && totalPages > 0) {
        if (e.key === "ArrowRight" || e.key === "d") setCurrentPage(p => Math.min(totalPages - 1, p + 1));
        if (e.key === "ArrowLeft" || e.key === "a") setCurrentPage(p => Math.max(0, p - 1));
      }
      if (e.key === "f") toggleFullscreen();
      if (e.key === "Escape") setShowControls(true);
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [readingMode, totalPages, toggleFullscreen]);

  // Chế độ từng trang: warm cache trang kế / trước (giảm chờ khi bấm next)
  useEffect(() => {
    if (readingMode !== "paged" || totalPages === 0) return;
    const warm = (i: number) => {
      if (i < 0 || i >= totalPages) return;
      const img = new Image();
      img.decoding = "async";
      img.src = pages[i];
    };
    warm(currentPage + 1);
    warm(currentPage - 1);
  }, [readingMode, pages, currentPage, totalPages]);

  useEffect(() => {
    if (readingMode === "paged") {
      setProgress(totalPages > 0 ? ((currentPage + 1) / totalPages) * 100 : 0);
    }
  }, [currentPage, readingMode, totalPages]);

  const navigateChapter = (dir: "prev" | "next") => {
    if (!manga) {
      return;
    }

    const target = dir === "next" ? manga.chapters[chapterIndex - 1] : manga.chapters[chapterIndex + 1];

    if (target) {
      navigate(`/manga/${manga.slug}/read/${target.id}`);
    }
  };

  if (isLoadingManga || isLoadingChapter) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-muted-foreground">Đang tải chương...</p>
      </div>
    );
  }

  if (!manga || !chapterData || !currentChapter) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-muted-foreground">Không tìm thấy chương.</p>
      </div>
    );
  }

  const totalChapters = manga.chapters.length;
  const hasPrev = chapterIndex < totalChapters - 1;
  const hasNext = chapterIndex > 0;

  const bgClass = readerTheme === "dark" ? "bg-background text-foreground" : readerTheme === "sepia" ? "reader-sepia" : "bg-muted text-foreground";

  return (
    <div className={`min-h-screen ${bgClass} select-none`} onClick={() => setShowControls(p => !p)}>
      <div className="reading-progress" style={{ width: `${progress}%` }} />

      {/* Top bar */}
      <AnimatePresence>
        {showControls && (
          <motion.header
            initial={{ y: -60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -60, opacity: 0 }}
            transition={{ type: "spring", duration: 0.25, bounce: 0 }}
            className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between glass px-4 py-2.5 border-b border-border/50"
            onClick={e => e.stopPropagation()}
          >
            <Link to={`/manga/${manga.slug}`} className="text-muted-foreground hover:text-foreground transition-colors">
              <X className="h-5 w-5" />
            </Link>
            <div className="text-center">
              <p className="text-xs font-semibold truncate max-w-[200px]">{manga.title}</p>
              <p className="text-[10px] text-muted-foreground">{currentChapter.title}</p>
            </div>
            <div className="flex items-center gap-1.5">
              {/* Reading mode */}
              <div className="hidden sm:flex items-center rounded-lg bg-secondary/80 p-0.5">
                <button onClick={() => setReadingMode("vertical")} className={`rounded-md p-1.5 text-xs ${readingMode === "vertical" ? "bg-accent text-foreground" : "text-muted-foreground"}`} title="Cuộn dọc">
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button onClick={() => setReadingMode("paged")} className={`rounded-md p-1.5 text-xs ${readingMode === "paged" ? "bg-accent text-foreground" : "text-muted-foreground"}`} title="Từng trang">
                  <Columns className="h-3.5 w-3.5" />
                </button>
                <button onClick={() => setReadingMode("webtoon")} className={`rounded-md p-1.5 text-xs ${readingMode === "webtoon" ? "bg-accent text-foreground" : "text-muted-foreground"}`} title="Webtoon">
                  <BookOpen className="h-3.5 w-3.5" />
                </button>
              </div>

              <button onClick={() => setZoom(z => Math.max(50, z - 10))} className="p-1.5 text-muted-foreground hover:text-foreground hidden sm:block">
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <span className="text-[10px] text-muted-foreground w-7 text-center hidden sm:block">{zoom}%</span>
              <button onClick={() => setZoom(z => Math.min(200, z + 10))} className="p-1.5 text-muted-foreground hover:text-foreground hidden sm:block">
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              <button onClick={() => setReaderTheme(t => t === "dark" ? "light" : t === "light" ? "sepia" : "dark")} className="p-1.5 text-muted-foreground hover:text-foreground">
                {readerTheme === "dark" ? <Moon className="h-3.5 w-3.5" /> : readerTheme === "sepia" ? <Palette className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
              </button>
              <button onClick={toggleFullscreen} className="p-1.5 text-muted-foreground hover:text-foreground hidden sm:block">
                <Maximize className="h-3.5 w-3.5" />
              </button>
              <button onClick={() => setShowChapterNav(p => !p)} className="p-1.5 text-muted-foreground hover:text-foreground">
                <List className="h-4 w-4" />
              </button>
            </div>
          </motion.header>
        )}
      </AnimatePresence>

      {/* Chapter nav drawer */}
      <AnimatePresence>
        {showChapterNav && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-background/70 backdrop-blur-sm"
            onClick={() => setShowChapterNav(false)}
          >
            <motion.div
              initial={{ x: 280 }}
              animate={{ x: 0 }}
              exit={{ x: 280 }}
              transition={{ type: "spring", duration: 0.3, bounce: 0 }}
              className="absolute right-0 top-0 bottom-0 w-72 bg-card border-l border-border overflow-y-auto"
              onClick={e => e.stopPropagation()}
            >
              <div className="sticky top-0 bg-card border-b border-border p-4">
                <h3 className="font-bold text-sm">Chọn chương</h3>
              </div>
              <div className="p-2 space-y-0.5">
                {manga.chapters.slice(0, 50).map(ch => (
                  <button
                    key={ch.id}
                    onClick={() => { navigate(`/manga/${manga.slug}/read/${ch.id}`); setShowChapterNav(false); }}
                    className={`w-full text-left rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                      ch.id === currentChapter.id ? "bg-primary text-primary-foreground" : "hover:bg-accent text-muted-foreground"
                    }`}
                  >
                    {ch.title}
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Pages */}
      {readingMode === "paged" ? (
        <div className="flex items-center justify-center min-h-screen pt-12" onClick={e => e.stopPropagation()}>
          {/* Tap zones */}
          <div className="tap-zone-left" onClick={() => setCurrentPage(p => Math.max(0, p - 1))} />
          <div className="tap-zone-right" onClick={() => setCurrentPage(p => Math.min(totalPages - 1, p + 1))} />
          
          <div className="relative" style={{ maxWidth: `${(zoom / 100) * 768}px` }}>
            <AnimatePresence mode="wait">
              <motion.img
                key={currentPage}
                src={pages[currentPage]}
                alt={`Page ${currentPage + 1}`}
                className="w-full max-h-[90vh] object-contain"
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -30 }}
                transition={{ duration: 0.2 }}
                decoding="async"
                fetchpriority="high"
              />
            </AnimatePresence>
            <div className="absolute bottom-4 right-4 rounded-lg bg-background/80 px-2 py-1 text-[10px] text-muted-foreground backdrop-blur">
              {currentPage + 1}/{totalPages}
            </div>
          </div>
        </div>
      ) : (
        <div className="mx-auto" style={{ maxWidth: `${(zoom / 100) * (readingMode === "webtoon" ? 640 : 768)}px` }}>
          <div className="pt-12" />
          {pages.map((page, i) => (
            <div key={`${chapter}-${i}`} className="relative">
              <LazyReaderImage
                src={page}
                alt={`Page ${i + 1}`}
                className="w-full"
                priority={i === 0}
                rootMarginPx={readingMode === "webtoon" ? 720 : 400}
                placeholderMinHeight={readingMode === "webtoon" ? "min-h-[70vh]" : "min-h-[40vh]"}
              />
              {readingMode !== "webtoon" && (
                <div className="pointer-events-none absolute bottom-3 right-3 z-10 rounded-md bg-background/70 px-1.5 py-0.5 text-[10px] text-muted-foreground backdrop-blur">
                  {i + 1}/{totalPages}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Bottom nav */}
      <div className={`border-t border-border ${readerTheme === "sepia" ? "bg-[hsl(36,33%,88%)]" : "bg-card"}`} onClick={e => e.stopPropagation()}>
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          {hasPrev ? (
            <button
              onClick={() => navigateChapter("prev")}
              className="flex items-center gap-1.5 rounded-lg bg-secondary px-3 py-2 text-xs font-medium transition-colors hover:bg-accent"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Chương trước
            </button>
          ) : <div />}
          <span className="text-xs text-muted-foreground">{currentChapter.number} / {totalChapters}</span>
          {hasNext ? (
            <button
              onClick={() => navigateChapter("next")}
              className="flex items-center gap-1.5 rounded-lg accent-gradient px-3 py-2 text-xs font-semibold text-primary-foreground"
            >
              Chương tiếp <ChevronRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <Link to={`/manga/${manga.slug}`} className="flex items-center gap-1.5 rounded-lg accent-gradient px-3 py-2 text-xs font-semibold text-primary-foreground">
              Hoàn thành
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};

export default Reader;
