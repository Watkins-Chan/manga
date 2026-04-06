import { AdminLayout } from "@/layouts/AdminLayout";
import { Search, Plus, Edit, Trash2, BookOpen, ExternalLink } from "lucide-react";
import { motion } from "framer-motion";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useRole } from "@/contexts/RoleContext";
import { useAdminMangas, useStudioMangaMutations } from "@/queries/useManagement";
import { PageMessage } from "@/components/LoadingState";
import { toast } from "@/components/ui/sonner";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import type { StudioMangaRow } from "@/types/api";

const statusClass = (status: string) => {
  if (status === "Ongoing") return "bg-success/10 text-success";
  if (status === "Hiatus") return "bg-warning/10 text-warning";
  return "bg-primary/10 text-primary";
};

const AdminManga = () => {
  const [query, setQuery] = useState("");
  const [pendingDelete, setPendingDelete] = useState<StudioMangaRow | null>(null);
  const { token } = useRole();
  const { data, isLoading, error } = useAdminMangas(token, query);
  const { deleteManga } = useStudioMangaMutations(token);

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    try {
      await deleteManga.mutateAsync(pendingDelete._id);
      toast.success("Đã xóa truyện và toàn bộ chapter liên quan.");
      setPendingDelete(null);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Không thể xóa truyện.");
    }
  };

  const items = data?.items ?? [];

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6">
          <h1 className="text-2xl font-bold font-display">Quản lý truyện</h1>
          <Button asChild className="rounded-xl accent-gradient text-primary-foreground hover:opacity-90">
            <Link to="/admin/manga/create" className="flex items-center gap-2">
              <Plus className="h-4 w-4" /> Thêm truyện
            </Link>
          </Button>
        </div>

        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm theo tiêu đề, tác giả, slug..."
            className="w-full rounded-xl bg-card border border-border pl-10 pr-4 py-2.5 text-sm outline-none focus:border-primary transition-colors"
          />
        </div>

        {error ? (
          <PageMessage message="Không tải được danh sách truyện." tone="error" />
        ) : isLoading ? (
          <PageMessage message="Đang tải truyện..." />
        ) : items.length === 0 ? (
          <PageMessage
            message={
              query.trim()
                ? "Không có truyện khớp bộ lọc."
                : "Chưa có truyện nào. Nhấn «Thêm truyện» để tạo."
            }
          />
        ) : (
          <div className="rounded-xl border border-border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-card">
                    <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Truyện</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground hidden md:table-cell">Trạng thái</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground hidden lg:table-cell">Chương</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground hidden lg:table-cell">Lượt xem</th>
                    <th className="text-right px-4 py-3 text-xs font-medium text-muted-foreground">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((m) => (
                    <tr key={m._id} className="border-b border-border last:border-0 hover:bg-accent/30 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3 min-w-[200px]">
                          <img src={m.cover} alt="" className="h-10 w-7 rounded object-cover shrink-0 bg-muted" />
                          <div className="min-w-0">
                            <p className="font-medium text-sm truncate">{m.title}</p>
                            <p className="text-xs text-muted-foreground truncate">{m.author}</p>
                            <p className="text-[10px] text-muted-foreground font-mono truncate">{m.slug}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell">
                        <span className={`text-xs px-2 py-0.5 rounded-full ${statusClass(m.status)}`}>{m.status}</span>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground hidden lg:table-cell tabular-nums">{m.chapterCount}</td>
                      <td className="px-4 py-3 text-xs text-muted-foreground hidden lg:table-cell tabular-nums">{m.views}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-0.5 flex-wrap">
                          <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" asChild title="Xem trên site">
                            <Link to={`/manga/${m.slug}`} target="_blank" rel="noreferrer">
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Link>
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" asChild title="Danh sách chương (studio)">
                            <Link to={`/studio/manga/${m.slug}/chapters`}>
                              <BookOpen className="h-3.5 w-3.5" />
                            </Link>
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" asChild title="Sửa thông tin">
                            <Link to={`/admin/manga/${m.slug}/edit`}>
                              <Edit className="h-3.5 w-3.5" />
                            </Link>
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 shrink-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                            title="Xóa truyện"
                            onClick={() => setPendingDelete(m)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <AlertDialog open={!!pendingDelete} onOpenChange={(open) => !open && setPendingDelete(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Xóa truyện?</AlertDialogTitle>
              <AlertDialogDescription>
                {pendingDelete ? (
                  <>
                    Truyện <strong className="text-foreground">{pendingDelete.title}</strong> và tất cả chapter, trang ảnh lưu trên server sẽ bị xóa vĩnh viễn. Không thể hoàn tác.
                  </>
                ) : null}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Hủy</AlertDialogCancel>
              <Button variant="destructive" disabled={deleteManga.isPending} onClick={handleConfirmDelete}>
                {deleteManga.isPending ? "Đang xóa…" : "Xóa vĩnh viễn"}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </motion.div>
    </AdminLayout>
  );
};

export default AdminManga;
