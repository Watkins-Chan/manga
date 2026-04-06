import { Header } from "@/components/Header";
import { ArrowLeft, Plus, Edit, Trash2, GripVertical } from "lucide-react";
import { motion } from "framer-motion";
import { Link, useParams } from "react-router-dom";
import { useRole } from "@/contexts/RoleContext";
import { useStudioChapterJobs, useStudioChapterMutations, useStudioChapters } from "@/queries/useManagement";
import { toast } from "@/components/ui/sonner";
import { PageMessage } from "@/components/LoadingState";
import { formatSafeLocaleDate, formatSafeLocaleDateTime } from "@/lib/utils";

const StudioChapters = () => {
  const { id } = useParams();
  const { token } = useRole();
  const { data, isLoading, error } = useStudioChapters(token, id || "");
  const { data: jobsData } = useStudioChapterJobs(token, id || "");
  const { deleteChapter } = useStudioChapterMutations(token, id || "");

  const handleDelete = async (chapterId: string) => {
    try {
      await deleteChapter.mutateAsync(chapterId);
      toast.success("Đã xóa chapter.");
    } catch (deleteError: any) {
      toast.error(deleteError.message || "Không thể xóa chapter.");
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 pt-20 pb-24 md:pb-16 max-w-4xl">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <Link to="/studio/manga" className="p-2 rounded-lg hover:bg-accent text-muted-foreground transition-colors">
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <div>
                <h1 className="text-2xl font-bold font-display">Quản lý chapters</h1>
                <p className="text-xs text-muted-foreground">{data?.manga.title || `Manga ID: ${id}`}</p>
              </div>
            </div>
            <Link
              to={`/studio/manga/${id}/chapters/create`}
              className="flex items-center gap-2 rounded-xl accent-gradient px-4 py-2.5 text-sm font-semibold text-primary-foreground"
            >
              <Plus className="h-4 w-4" /> Thêm chapter
            </Link>
          </div>

          <div className="space-y-2">
            {isLoading ? (
              <PageMessage title="Đang tải chapters..." />
            ) : error ? (
              <PageMessage title="Không tải được chapter" description={(error as Error).message} />
            ) : data?.items.length ? data.items.map((ch) => (
              <div key={ch.id} className="flex items-center gap-3 rounded-xl bg-card border border-border p-3 hover:bg-card-hover transition-colors">
                <GripVertical className="h-4 w-4 text-muted-foreground/50 cursor-grab shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">Chapter {ch.number}: {ch.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {ch.pages} trang · {ch.views.toLocaleString()} views · {formatSafeLocaleDate(ch.date)}
                  </p>
                </div>
                <div className="flex gap-1 shrink-0">
                  <Link to={`/studio/manga/${id}/chapters/${ch.id}/edit`} className="p-2 rounded-lg hover:bg-accent text-muted-foreground transition-colors">
                    <Edit className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    onClick={() => handleDelete(ch.id)}
                    className="p-2 rounded-lg hover:bg-destructive/10 text-destructive transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )) : (
              <PageMessage title="Chưa có chapter nào" description="Hãy tạo chapter đầu tiên cho truyện này." />
            )}
          </div>

          {!!jobsData?.items.length && (
            <section className="mt-8">
              <div className="mb-3">
                <h2 className="text-lg font-semibold font-display">Lich su import ZIP</h2>
                <p className="text-xs text-muted-foreground">Cap nhat tu dong moi 3 giay.</p>
              </div>
              <div className="space-y-2">
                {jobsData.items.map((job) => (
                  <div key={job.id} className="rounded-xl border border-border bg-card p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium">
                          {job.item ? `Chapter ${job.item.number}: ${job.item.title}` : "ZIP import"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {job.message} · {formatSafeLocaleDateTime(job.createdAt)}
                        </p>
                        {job.error && (
                          <p className="mt-1 text-xs text-destructive">{job.error}</p>
                        )}
                      </div>
                      <span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${
                        job.status === "completed"
                          ? "bg-primary/15 text-primary"
                          : job.status === "failed"
                            ? "bg-destructive/10 text-destructive"
                            : "bg-accent text-muted-foreground"
                      }`}>
                        {job.status}
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-accent">
                      <div className="h-full bg-primary transition-all" style={{ width: `${job.progress}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </motion.div>
      </main>
    </div>
  );
};

export default StudioChapters;
