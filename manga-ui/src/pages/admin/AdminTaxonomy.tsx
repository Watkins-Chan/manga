import { AdminLayout } from "@/layouts/AdminLayout";
import { PageMessage } from "@/components/LoadingState";
import { useRole } from "@/contexts/RoleContext";
import { useAdminTaxonomies, useAdminTaxonomyMutations } from "@/queries/useManagement";
import type { AdminTaxonomyKind, AdminTaxonomyRow } from "@/types/api";
import { motion } from "framer-motion";
import { Edit, Plus, Search, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { toast } from "@/components/ui/sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { formatSafeLocaleDate } from "@/lib/utils";

const PATH_TO_KIND: Record<string, AdminTaxonomyKind> = {
  "/admin/genres": "genre",
  "/admin/tags": "tag",
  "/admin/authors": "author",
  "/admin/artists": "artist",
  "/admin/publishers": "publisher",
};

const PAGE_TITLE: Record<AdminTaxonomyKind, string> = {
  genre: "Quản lý thể loại",
  tag: "Quản lý tag",
  author: "Quản lý tác giả",
  artist: "Quản lý họa sĩ",
  publisher: "Quản lý nhà xuất bản",
};

function AdminTaxonomyBody({ kind }: { kind: AdminTaxonomyKind }) {
  const [filter, setFilter] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [createName, setCreateName] = useState("");
  const [editRow, setEditRow] = useState<AdminTaxonomyRow | null>(null);
  const [editName, setEditName] = useState("");
  const [pendingDelete, setPendingDelete] = useState<AdminTaxonomyRow | null>(null);

  const { token } = useRole();
  const { data, isLoading, error } = useAdminTaxonomies(token, kind);
  const { createTaxonomy, updateTaxonomy, deleteTaxonomy, renameTaxonomyValue, deleteTaxonomyByValue } =
    useAdminTaxonomyMutations(token, kind);

  const items = data?.items ?? [];
  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return items;
    return items.filter((row) => row.name.toLowerCase().includes(q));
  }, [items, filter]);

  const title = PAGE_TITLE[kind];

  const handleCreate = async () => {
    const name = createName.trim();
    if (!name) {
      toast.error("Nhập tên.");
      return;
    }
    try {
      await createTaxonomy.mutateAsync(name);
      toast.success("Đã thêm.");
      setCreateOpen(false);
      setCreateName("");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Không thể tạo.");
    }
  };

  const handleSaveEdit = async () => {
    if (!editRow) return;
    const name = editName.trim();
    if (!name) {
      toast.error("Nhập tên.");
      return;
    }
    try {
      const implicit = editRow.implicit === true || editRow.id == null;
      if (implicit) {
        await renameTaxonomyValue.mutateAsync({ oldName: editRow.name, newName: name });
      } else {
        await updateTaxonomy.mutateAsync({ id: editRow.id as string, name });
      }
      toast.success("Đã cập nhật.");
      setEditRow(null);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Không thể cập nhật.");
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    try {
      const implicit = pendingDelete.implicit === true || pendingDelete.id == null;
      if (implicit) {
        await deleteTaxonomyByValue.mutateAsync(pendingDelete.name);
      } else {
        await deleteTaxonomy.mutateAsync(pendingDelete.id as string);
      }
      toast.success("Đã xóa.");
      setPendingDelete(null);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Không thể xóa.");
    }
  };

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6">
          <h1 className="text-2xl font-bold font-display">{title}</h1>
          <Button
            type="button"
            className="rounded-xl accent-gradient text-primary-foreground shrink-0"
            onClick={() => {
              setCreateName("");
              setCreateOpen(true);
            }}
          >
            <Plus className="h-4 w-4 mr-2" />
            Thêm mới
          </Button>
        </div>

        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Tìm theo tên…"
            className="w-full rounded-xl bg-card border border-border pl-10 pr-4 py-2.5 text-sm outline-none focus:border-primary transition-colors"
          />
        </div>

        {error ? (
          <PageMessage message="Không tải được danh sách." tone="error" />
        ) : isLoading ? (
          <PageMessage message="Đang tải…" />
        ) : filtered.length === 0 ? (
          <PageMessage message={filter.trim() ? "Không có kết quả." : "Chưa có mục nào."} />
        ) : (
          <div className="rounded-xl border border-border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 border-b border-border">
                  <tr>
                    <th className="text-left font-medium px-4 py-3">Tên</th>
                    <th className="text-left font-medium px-4 py-3 w-28">Đang dùng</th>
                    <th className="text-left font-medium px-4 py-3 w-36">Cập nhật</th>
                    <th className="text-right font-medium px-4 py-3 w-32">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((row) => (
                    <tr
                      key={row.id ?? `implicit:${row.name}`}
                      className="border-b border-border last:border-0 hover:bg-muted/20"
                    >
                      <td className="px-4 py-3 font-medium">
                        <span className="align-middle">{row.name}</span>
                        {(row.implicit || row.id == null) && (
                          <span className="ml-2 text-xs font-normal text-muted-foreground align-middle">
                            (trên manga)
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{row.usageCount}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {formatSafeLocaleDate(row.updatedAt ?? row.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            aria-label="Sửa"
                            onClick={() => {
                              setEditRow(row);
                              setEditName(row.name);
                            }}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:text-destructive"
                            aria-label="Xóa"
                            onClick={() => setPendingDelete(row)}
                          >
                            <Trash2 className="h-4 w-4" />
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
      </motion.div>

      <Sheet open={createOpen} onOpenChange={setCreateOpen}>
        <SheetContent className="sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Thêm {title.toLowerCase()}</SheetTitle>
            <SheetDescription>Nhập tên hiển thị (trùng tên trong cùng loại sẽ bị từ chối).</SheetDescription>
          </SheetHeader>
          <div className="space-y-4 mt-6">
            <div className="space-y-2">
              <Label htmlFor="tax-create-name">Tên</Label>
              <Input
                id="tax-create-name"
                value={createName}
                onChange={(e) => setCreateName(e.target.value)}
                placeholder="Ví dụ: Action"
              />
            </div>
            <Button
              type="button"
              className="w-full accent-gradient text-primary-foreground"
              disabled={createTaxonomy.isPending}
              onClick={handleCreate}
            >
              {createTaxonomy.isPending ? "Đang lưu…" : "Tạo"}
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      <Sheet
        open={!!editRow}
        onOpenChange={(open) => {
          if (!open) setEditRow(null);
        }}
      >
        <SheetContent className="sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Sửa tên</SheetTitle>
            <SheetDescription>
              Đổi tên sẽ cập nhật giá trị tương ứng trên các manga đang dùng mục này.
            </SheetDescription>
          </SheetHeader>
          <div className="space-y-4 mt-6">
            <div className="space-y-2">
              <Label htmlFor="tax-edit-name">Tên</Label>
              <Input
                id="tax-edit-name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
              />
            </div>
            <Button
              type="button"
              className="w-full accent-gradient text-primary-foreground"
              disabled={updateTaxonomy.isPending || renameTaxonomyValue.isPending}
              onClick={handleSaveEdit}
            >
              {updateTaxonomy.isPending || renameTaxonomyValue.isPending ? "Đang lưu…" : "Lưu"}
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      <AlertDialog open={!!pendingDelete} onOpenChange={(open) => !open && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa mục này?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingDelete ? (
                <>
                  <span className="font-medium text-foreground">{pendingDelete.name}</span>
                  {pendingDelete.usageCount > 0 ? (
                    <>
                      {" "}
                      đang được dùng trên {pendingDelete.usageCount} manga — giá trị sẽ được gỡ hoặc thay thế theo
                      quy tắc hệ thống.
                    </>
                  ) : (
                    <> — không còn manga nào tham chiếu.</>
                  )}
                </>
              ) : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteTaxonomy.isPending || deleteTaxonomyByValue.isPending}
              onClick={(e) => {
                e.preventDefault();
                void handleConfirmDelete();
              }}
            >
              {deleteTaxonomy.isPending || deleteTaxonomyByValue.isPending ? "Đang xóa…" : "Xóa"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}

export default function AdminTaxonomy() {
  const { pathname } = useLocation();
  const kind = PATH_TO_KIND[pathname];

  if (!kind) {
    return (
      <AdminLayout>
        <PageMessage message="Trang không hợp lệ." tone="error" />
      </AdminLayout>
    );
  }

  return <AdminTaxonomyBody kind={kind} />;
}
