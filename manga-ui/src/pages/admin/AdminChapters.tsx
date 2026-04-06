import { AdminLayout } from "@/layouts/AdminLayout";
import {
  Search,
  Plus,
  Edit,
  Trash2,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Filter,
} from "lucide-react";
import { motion } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import { useMemo, useState } from "react";
import { useRole } from "@/contexts/RoleContext";
import { useAdminChapters, useAdminChapterDelete, useAdminMangas } from "@/queries/useManagement";
import { PageMessage } from "@/components/LoadingState";
import { toast } from "@/components/ui/sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useDebounce } from "@/hooks/useDebounce";
import { adminChapterNumericSortKey, formatSafeLocaleDate } from "@/lib/utils";
import type { AdminChapterRow } from "@/types/api";

const ALL_MANGA = "__all__";
const PAGE_SIZE = 25;

const AdminChapters = () => {
  const navigate = useNavigate();
  const { token } = useRole();
  const [page, setPage] = useState(1);
  const [chapterSearch, setChapterSearch] = useState("");
  const [mangaSlug, setMangaSlug] = useState("");
  const [filterMangaSearch, setFilterMangaSearch] = useState("");
  const [sheetMangaSearch, setSheetMangaSearch] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<AdminChapterRow | null>(null);

  const debouncedQ = useDebounce(chapterSearch, 350);
  const debouncedFilterManga = useDebounce(filterMangaSearch, 200);
  const debouncedSheetManga = useDebounce(sheetMangaSearch, 200);

  const { data, isLoading, error, isPlaceholderData } = useAdminChapters(token, {
    page,
    limit: PAGE_SIZE,
    q: debouncedQ,
    manga: mangaSlug || undefined,
  });

  const { data: mangasData } = useAdminMangas(token, "");
  const deleteChapter = useAdminChapterDelete(token);

  const filteredMangasForPicker = useMemo(() => {
    const items = mangasData?.items ?? [];
    const q = debouncedSheetManga.trim().toLowerCase();
    if (!q) return items.slice(0, 100);
    return items
      .filter(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          m.slug.toLowerCase().includes(q) ||
          (m.author || "").toLowerCase().includes(q)
      )
      .slice(0, 100);
  }, [mangasData?.items, debouncedSheetManga]);

  const mangaOptions = useMemo(() => {
    const items = mangasData?.items ?? [];
    const q = debouncedFilterManga.trim().toLowerCase();
    if (!q) return items.slice(0, 150);
    return items
      .filter(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          m.slug.toLowerCase().includes(q)
      )
      .slice(0, 150);
  }, [mangasData?.items, debouncedFilterManga]);

  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  /** Tên truyện (vi) → số chương từ tiêu đề/field (khớp logic API). */
  const sortedItems = useMemo(() => {
    const raw = data?.items ?? [];
    return [...raw].sort((a, b) => {
      const titleA = a.manga.slug ? a.manga.title.toLowerCase() : "\uffff";
      const titleB = b.manga.slug ? b.manga.title.toLowerCase() : "\uffff";
      const t = titleA.localeCompare(titleB, "vi");
      if (t !== 0) return t;
      const na = adminChapterNumericSortKey(a);
      const nb = adminChapterNumericSortKey(b);
      if (na !== nb) return na - nb;
      return a.id.localeCompare(b.id);
    });
  }, [data?.items]);

  const rangeStart = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(page * PAGE_SIZE, total);

  const onPickMangaForNewChapter = (slug: string) => {
    setAddOpen(false);
    setSheetMangaSearch("");
    navigate(`/studio/manga/${slug}/chapters/create`);
  };

  const confirmDelete = async () => {
    if (!pendingDelete?.manga.slug) {
      toast.error("Không xác định được truyện của chapter này.");
      return;
    }
    try {
      await deleteChapter.mutateAsync({
        mangaSlug: pendingDelete.manga.slug,
        chapterId: pendingDelete.id,
      });
      toast.success("Đã xóa chapter.");
      setPendingDelete(null);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Không thể xóa chapter.");
    }
  };

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold font-display tracking-tight">Chapter toàn hệ thống</h1>
            <p className="text-sm text-muted-foreground mt-1 max-w-xl">
              Xem chapter thuộc truyện nào, lọc nhanh, mở chỉnh sửa hoặc thêm chapter mới cho một truyện.{" "}
              <span className="text-muted-foreground/80">
                Danh sách sắp theo tên truyện (A→Z), trong cùng truyện theo số chương tăng dần.
              </span>
            </p>
          </div>
          <Button
            type="button"
            className="rounded-xl accent-gradient text-primary-foreground shrink-0"
            onClick={() => setAddOpen(true)}
          >
            <Plus className="h-4 w-4 mr-2" />
            Thêm chapter
          </Button>
        </div>

        <div className="rounded-2xl border border-border bg-card/40 p-4 md:p-5 space-y-4">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground uppercase tracking-wide">
            <Filter className="h-3.5 w-3.5" />
            Bộ lọc
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Tìm chapter</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                <Input
                  value={chapterSearch}
                  onChange={(e) => {
                    setChapterSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Tiêu đề hoặc số chương…"
                  className="pl-9 rounded-xl bg-background"
                />
              </div>
            </div>
            <div className="space-y-1.5 md:col-span-2 lg:col-span-2">
              <label className="text-xs font-medium text-muted-foreground">Truyện</label>
              <div className="flex flex-col sm:flex-row gap-2">
                <Input
                  value={filterMangaSearch}
                  onChange={(e) => setFilterMangaSearch(e.target.value)}
                  placeholder="Gõ để thu hẹp danh sách truyện…"
                  className="rounded-xl bg-background sm:max-w-xs"
                />
                <Select
                  value={mangaSlug || ALL_MANGA}
                  onValueChange={(v) => {
                    setMangaSlug(v === ALL_MANGA ? "" : v);
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="rounded-xl bg-background w-full sm:flex-1">
                    <SelectValue placeholder="Tất cả truyện" />
                  </SelectTrigger>
                  <SelectContent className="max-h-64">
                    <SelectItem value={ALL_MANGA}>Tất cả truyện</SelectItem>
                    {mangaOptions.map((m) => (
                      <SelectItem key={m._id} value={m.slug} className="truncate">
                        {m.title} · {m.slug}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </div>

        {error ? (
          <PageMessage message="Không tải được danh sách chapter." tone="error" />
        ) : isLoading && !data ? (
          <PageMessage message="Đang tải chapter…" />
        ) : sortedItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card/30 p-12 text-center">
            <BookOpen className="h-10 w-10 mx-auto text-muted-foreground mb-3 opacity-60" />
            <p className="text-sm font-medium text-foreground">Không có chapter nào</p>
            <p className="text-xs text-muted-foreground mt-1">
              Thử đổi bộ lọc hoặc thêm chapter cho một truyện.
            </p>
            <Button type="button" variant="outline" className="mt-4 rounded-xl" onClick={() => setAddOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Thêm chapter
            </Button>
          </div>
        ) : (
          <>
            <div
              className={`rounded-2xl border border-border overflow-hidden bg-card/30 ${isPlaceholderData ? "opacity-70" : ""}`}
            >
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent border-border">
                      <TableHead className="w-[min(32%,280px)]">Truyện</TableHead>
                      <TableHead>Chapter</TableHead>
                      <TableHead className="w-24 text-right hidden lg:table-cell">Trang</TableHead>
                      <TableHead className="w-32 hidden xl:table-cell">Cập nhật</TableHead>
                      <TableHead className="text-right w-40">Thao tác</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedItems.map((row) => (
                      <TableRow key={row.id} className="border-border">
                        <TableCell>
                          <div className="flex items-center gap-3 min-w-0">
                            {row.manga.cover ? (
                              <img
                                src={row.manga.cover}
                                alt=""
                                className="h-11 w-8 rounded object-cover shrink-0 bg-muted"
                              />
                            ) : (
                              <div className="h-11 w-8 rounded bg-muted shrink-0" />
                            )}
                            <div className="min-w-0">
                              <p className="font-medium text-sm truncate">{row.manga.title}</p>
                              <p className="text-[11px] text-muted-foreground font-mono truncate">{row.manga.slug || "—"}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="secondary" className="tabular-nums font-mono text-xs">
                              #{row.number}
                            </Badge>
                            <span className="text-sm truncate max-w-[220px]">{row.title}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right tabular-nums text-muted-foreground hidden lg:table-cell">
                          {row.pageCount}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground hidden xl:table-cell">
                          {formatSafeLocaleDate(row.date)}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-0.5 flex-wrap">
                            {row.manga.slug ? (
                              <>
                                <Button variant="ghost" size="icon" className="h-8 w-8" asChild title="Xem đọc">
                                  <Link to={`/manga/${row.manga.slug}/read/${row.id}`} target="_blank" rel="noreferrer">
                                    <ExternalLink className="h-3.5 w-3.5" />
                                  </Link>
                                </Button>
                                <Button variant="ghost" size="icon" className="h-8 w-8" asChild title="Sửa chapter">
                                  <Link to={`/studio/manga/${row.manga.slug}/chapters/${row.id}/edit`}>
                                    <Edit className="h-3.5 w-3.5" />
                                  </Link>
                                </Button>
                              </>
                            ) : null}
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                              title="Xóa"
                              onClick={() => setPendingDelete(row)}
                              disabled={!row.manga.slug}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="md:hidden divide-y divide-border">
                {sortedItems.map((row) => (
                  <div key={row.id} className="p-4 space-y-3">
                    <div className="flex gap-3">
                      {row.manga.cover ? (
                        <img src={row.manga.cover} alt="" className="h-16 w-11 rounded object-cover shrink-0 bg-muted" />
                      ) : (
                        <div className="h-16 w-11 rounded bg-muted shrink-0" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold leading-tight">{row.manga.title}</p>
                        <p className="text-[11px] text-muted-foreground font-mono mt-0.5">{row.manga.slug || "—"}</p>
                        <div className="flex flex-wrap items-center gap-2 mt-2">
                          <Badge variant="secondary" className="text-xs">
                            Ch.{row.number}
                          </Badge>
                          <span className="text-xs text-muted-foreground">{row.pageCount} trang</span>
                          <span className="text-xs text-muted-foreground">{formatSafeLocaleDate(row.date)}</span>
                        </div>
                        <p className="text-sm mt-1 line-clamp-2">{row.title}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {row.manga.slug ? (
                        <>
                          <Button size="sm" variant="outline" className="rounded-lg" asChild>
                            <Link to={`/manga/${row.manga.slug}/read/${row.id}`} target="_blank" rel="noreferrer">
                              <ExternalLink className="h-3.5 w-3.5 mr-1.5" />
                              Đọc
                            </Link>
                          </Button>
                          <Button size="sm" variant="outline" className="rounded-lg" asChild>
                            <Link to={`/studio/manga/${row.manga.slug}/chapters/${row.id}/edit`}>
                              <Edit className="h-3.5 w-3.5 mr-1.5" />
                              Sửa
                            </Link>
                          </Button>
                        </>
                      ) : null}
                      <Button
                        size="sm"
                        variant="destructive"
                        className="rounded-lg"
                        disabled={!row.manga.slug}
                        onClick={() => setPendingDelete(row)}
                      >
                        <Trash2 className="h-3.5 w-3.5 mr-1.5" />
                        Xóa
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-muted-foreground">
              <p>
                {total === 0 ? "0 kết quả" : `${rangeStart}–${rangeEnd} / ${total} chapter`}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-lg"
                  disabled={page <= 1 || isPlaceholderData}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Trước
                </Button>
                <span className="text-xs tabular-nums px-2">
                  Trang {page} / {totalPages}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-lg"
                  disabled={page >= totalPages || isPlaceholderData}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Sau
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </>
        )}
      </motion.div>

      <Sheet
        open={addOpen}
        onOpenChange={(open) => {
          setAddOpen(open);
          if (!open) setSheetMangaSearch("");
        }}
      >
        <SheetContent side="right" className="w-full sm:max-w-md flex flex-col">
          <SheetHeader>
            <SheetTitle>Chọn truyện để thêm chapter</SheetTitle>
            <SheetDescription>
              Bạn sẽ được chuyển tới màn hình upload chapter (studio) cho truyện đã chọn.
            </SheetDescription>
          </SheetHeader>
          <div className="mt-4 space-y-3 flex-1 flex flex-col min-h-0">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                className="pl-9 rounded-xl"
                placeholder="Tìm theo tên, slug, tác giả…"
                value={sheetMangaSearch}
                onChange={(e) => setSheetMangaSearch(e.target.value)}
              />
            </div>
            <div className="flex-1 overflow-y-auto rounded-xl border border-border bg-muted/20 min-h-[200px]">
              {filteredMangasForPicker.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-10 px-4">Không tìm thấy truyện.</p>
              ) : (
                <ul className="p-2 space-y-1">
                  {filteredMangasForPicker.map((m) => (
                    <li key={m._id}>
                      <button
                        type="button"
                        className="w-full flex items-center gap-3 rounded-lg px-2 py-2.5 text-left hover:bg-accent transition-colors"
                        onClick={() => onPickMangaForNewChapter(m.slug)}
                      >
                        <img src={m.cover} alt="" className="h-12 w-9 rounded object-cover shrink-0 bg-background" />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium truncate">{m.title}</p>
                          <p className="text-[11px] text-muted-foreground font-mono truncate">{m.slug}</p>
                        </div>
                        <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </SheetContent>
      </Sheet>

      <AlertDialog open={!!pendingDelete} onOpenChange={(open) => !open && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa chapter?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingDelete ? (
                <>
                  Chapter <strong className="text-foreground">#{pendingDelete.number}</strong> —{" "}
                  <strong className="text-foreground">{pendingDelete.title}</strong>
                  {pendingDelete.manga.title ? (
                    <>
                      {" "}
                      của truyện <strong className="text-foreground">{pendingDelete.manga.title}</strong>
                    </>
                  ) : null}{" "}
                  và toàn bộ trang ảnh sẽ bị xóa vĩnh viễn.
                </>
              ) : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <Button variant="destructive" disabled={deleteChapter.isPending} onClick={confirmDelete}>
              {deleteChapter.isPending ? "Đang xóa…" : "Xóa vĩnh viễn"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
};

export default AdminChapters;
