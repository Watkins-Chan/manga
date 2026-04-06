import { Header } from "@/components/Header";
import { ArrowLeft, Save, Upload, X, Image, GripVertical, Eye, Replace, Calendar, Hash, BookOpen, Type, FileArchive } from "lucide-react";
import { motion, Reorder, AnimatePresence } from "framer-motion";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useState, useRef, useCallback, useMemo, useEffect } from "react";
import imageCompression from "browser-image-compression";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/sonner";
import { useRole } from "@/contexts/RoleContext";
import { useStudioChapterMutations, useStudioChapters } from "@/queries/useManagement";
import { api } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";
import { signedAssetQueryOptions } from "@/queries/signedUrlQueryOptions";
import { queryClient } from "@/providers/ReactQueryProvider";
import { toDateInputValue } from "@/lib/utils";

interface PageItem {
  id: string;
  name: string;
  url: string;
  originalSize: number;
  compressedSize: number;
  size: number;
  progress: number;
  status: "uploading" | "compressing" | "done" | "error";
}

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp", "application/zip", "application/x-zip-compressed"];
const ACCEPTED_EXT = ".jpg,.jpeg,.png,.webp,.zip";

const formatSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
};

const toDataUrl = async (url: string) => {
  if (url.startsWith("data:") || url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }

  if (url.startsWith("blob:")) {
    const response = await fetch(url);
    const blob = await response.blob();

    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("Không thể đọc ảnh đã tải lên."));
      reader.readAsDataURL(blob);
    });
  }

  return url;
};

const StudioChapterEdit = () => {
  const { id, chapterId } = useParams();
  const isCreate = !chapterId;
  const navigate = useNavigate();
  const location = useLocation();
  const { token } = useRole();
  const { data: chaptersData } = useStudioChapters(token, id || "");
  const { createChapter, updateChapter } = useStudioChapterMutations(token, id || "");
  const currentChapter = chaptersData?.items.find((item) => item.id === chapterId);
  const { data: chapterDetail } = useQuery({
    queryKey: ["chapter-detail", chapterId],
    queryFn: () => api.getChapter(chapterId || ""),
    enabled: !!chapterId,
    ...signedAssetQueryOptions,
  });

  const [volume, setVolume] = useState("1");
  const [chapterNum, setChapterNum] = useState(isCreate ? "" : chapterId || "");
  const [title, setTitle] = useState(isCreate ? "" : `Chapter ${chapterId}`);
  const [releaseDate, setReleaseDate] = useState(new Date().toISOString().split("T")[0]);

  const [pages, setPages] = useState<PageItem[]>([]);
  const [archiveFile, setArchiveFile] = useState<File | null>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [previewPage, setPreviewPage] = useState(0);
  const [submitPhase, setSubmitPhase] = useState<"idle" | "reading-zip" | "saving" | "processing-zip">("idle");
  const [zipReadProgress, setZipReadProgress] = useState(0);
  const [serverZipProgress, setServerZipProgress] = useState(0);
  const [serverZipMessage, setServerZipMessage] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceIndexRef = useRef<number | null>(null);
  const hasShownRedirectToastRef = useRef(false);

  const totalProgress = useMemo(() => {
    if (pages.length === 0) return 0;
    return Math.round(pages.reduce((sum, p) => sum + p.progress, 0) / pages.length);
  }, [pages]);

  useEffect(() => {
    if (currentChapter) {
      setChapterNum(String(currentChapter.number));
      setTitle(currentChapter.title || `Chapter ${currentChapter.number}`);
      setReleaseDate(toDateInputValue(currentChapter.date));
    }
  }, [currentChapter]);

  useEffect(() => {
    if (!chapterDetail?.pages?.length || pages.length > 0) {
      return;
    }

    setPages(
      chapterDetail.pages.map((url, index) => ({
        id: `${chapterId}-${index}`,
        name: `page-${index + 1}`,
        url,
        originalSize: 0,
        compressedSize: 0,
        size: 0,
        progress: 100,
        status: "done" as const,
      }))
    );
  }, [chapterDetail?.pages, chapterId, pages.length]);

  useEffect(() => {
    const redirectState = location.state as { extractedFromZip?: boolean; extractedPages?: number } | null;

    if (!redirectState?.extractedFromZip || hasShownRedirectToastRef.current) {
      return;
    }

    hasShownRedirectToastRef.current = true;
    toast.success(`Đã giải nén ${redirectState.extractedPages || 0} trang từ file ZIP.`);
    navigate(location.pathname, { replace: true, state: null });
  }, [location.pathname, location.state, navigate]);

  const compressAndFinalize = useCallback(async (page: PageItem, file: File) => {
    setPages(prev => prev.map(p => p.id === page.id ? { ...p, progress: 30, status: "compressing" } : p));
    try {
      const isImage = file.type.startsWith("image/");
      let finalFile = file;
      if (isImage) {
        finalFile = await imageCompression(file, {
          maxSizeMB: 1,
          maxWidthOrHeight: 2048,
          useWebWorker: true,
          onProgress: (p) => {
            setPages(prev => prev.map(pg => pg.id === page.id ? { ...pg, progress: 30 + p * 0.65 } : pg));
          },
        });
      }
      const compressedUrl = URL.createObjectURL(finalFile);
      setPages(prev => prev.map(p => p.id === page.id ? {
        ...p,
        url: compressedUrl,
        compressedSize: finalFile.size,
        progress: 100,
        status: "done",
      } : p));
    } catch {
      setPages(prev => prev.map(p => p.id === page.id ? { ...p, progress: 100, status: "error" } : p));
      toast.error(`Không thể nén ${page.name}.`);
    }
  }, []);

  const processFiles = useCallback((files: FileList | File[]) => {
    const fileArray = Array.from(files)
      .filter(f => ACCEPTED_TYPES.includes(f.type))
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));

    if (fileArray.length === 0) {
      toast.error("Chỉ chấp nhận JPG, PNG, WEBP hoặc ZIP.");
      return;
    }

    const zipFile = fileArray.find((file) => file.type === "application/zip" || file.type === "application/x-zip-compressed" || file.name.toLowerCase().endsWith(".zip"));
    if (zipFile) {
      if (fileArray.length > 1) {
        toast.error("Chỉ được chọn một file ZIP mỗi lần.");
        return;
      }

      setArchiveFile(zipFile);
      setPages([]);
      replaceIndexRef.current = null;
      return;
    }

    setArchiveFile(null);

    if (replaceIndexRef.current !== null) {
      const idx = replaceIndexRef.current;
      const file = fileArray[0];
      const newPage: PageItem = {
        id: crypto.randomUUID(),
        name: file.name,
        url: URL.createObjectURL(file),
        originalSize: file.size,
        compressedSize: file.size,
        size: file.size,
        progress: 0,
        status: "uploading",
      };
      setPages(prev => prev.map((p, i) => i === idx ? newPage : p));
      compressAndFinalize(newPage, file);
      replaceIndexRef.current = null;
      return;
    }

    const newPages: PageItem[] = fileArray.map(file => ({
      id: crypto.randomUUID(),
      name: file.name,
      url: URL.createObjectURL(file),
      originalSize: file.size,
      compressedSize: file.size,
      size: file.size,
      progress: 0,
      status: "uploading" as const,
    }));

    setPages(prev => [...prev, ...newPages]);
    fileArray.forEach((file, i) => compressAndFinalize(newPages[i], file));
  }, [compressAndFinalize]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(false);
    if (e.dataTransfer.files.length) processFiles(e.dataTransfer.files);
  }, [processFiles]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(true);
  }, []);

  const handleDragLeave = useCallback(() => setIsDraggingOver(false), []);

  const removePage = useCallback((id: string) => {
    setPages(prev => prev.filter(p => p.id !== id));
  }, []);

  const replacePage = useCallback((index: number) => {
    replaceIndexRef.current = index;
    fileInputRef.current?.click();
  }, []);

  const allDone = archiveFile ? true : pages.length > 0 && pages.every(p => p.status === "done");
  const isSubmitting = submitPhase !== "idle" || createChapter.isPending || updateChapter.isPending;

  const waitForChapterJob = useCallback(async (jobId: string) => {
    setSubmitPhase("processing-zip");
    setServerZipProgress(0);
    setServerZipMessage("Đang chờ server xử lý ZIP...");

    for (let attempt = 0; attempt < 240; attempt += 1) {
      const data = await api.getStudioChapterJob(token || "", jobId);
      setServerZipProgress(data.job.progress);
      setServerZipMessage(data.job.message);

      if (data.job.status === "completed") {
        return data.job.item;
      }

      if (data.job.status === "failed") {
        throw new Error(data.job.error || data.job.message || "ZIP processing failed");
      }

      await new Promise((resolve) => setTimeout(resolve, 1000));
    }

    throw new Error("ZIP processing timed out");
  }, [token]);

  const handleSubmit = async () => {
    try {
      setSubmitPhase(archiveFile ? "reading-zip" : "saving");
      setZipReadProgress(archiveFile ? 100 : 100);
      setSubmitPhase("saving");
      const serializedPages = archiveFile
        ? []
        : await Promise.all(
            pages.map(async (page, index) => ({
              index,
              url: await toDataUrl(page.url),
              localPath: page.url,
            }))
          );

      const payload = archiveFile
        ? (() => {
            const formData = new FormData();
            formData.append("title", title || `Chapter ${chapterNum}`);
            formData.append("number", String(Number(chapterNum)));
            formData.append("releaseDate", releaseDate);
            formData.append("zipFile", archiveFile);
            return formData;
          })()
        : {
            title: title || `Chapter ${chapterNum}`,
            number: Number(chapterNum),
            releaseDate,
            pages: serializedPages,
          };

      if (isCreate) {
        const response = await createChapter.mutateAsync(payload);
        if (archiveFile && response.jobId) {
          const completedItem = await waitForChapterJob(response.jobId);
          toast.success("Tạo chapter thành công.");
          if (completedItem?.id) {
            navigate(`/studio/manga/${id}/chapters/${completedItem.id}/edit`, {
              state: {
                extractedFromZip: true,
                extractedPages: completedItem.pages,
              },
            });
            return;
          }
        } else if (archiveFile && response.item.id) {
          toast.success("Tạo chapter thành công.");
          navigate(`/studio/manga/${id}/chapters/${response.item.id}/edit`, {
            state: {
              extractedFromZip: true,
              extractedPages: response.item.pages,
            },
          });
          return;
        }
        toast.success("Tạo chapter thành công.");
      } else if (chapterId) {
        const response = await updateChapter.mutateAsync({ id: chapterId, payload });
        if (archiveFile && response.jobId) {
          const completedItem = await waitForChapterJob(response.jobId);
          toast.success("Cập nhật chapter thành công.");
          setArchiveFile(null);
          setPages([]);
          await queryClient.invalidateQueries({ queryKey: ["chapter-detail", chapterId] });
          await queryClient.invalidateQueries({ queryKey: ["studio-chapters", token, id || ""] });
          if (completedItem?.pages) {
            toast.success(`Đã cập nhật ${completedItem.pages} trang từ file ZIP.`);
          }
          navigate(location.pathname, { replace: true, state: null });
          return;
        }
        toast.success("Cập nhật chapter thành công.");
      }

      navigate(`/studio/manga/${id}/chapters`);
    } catch (error: any) {
      toast.error(error.message || "Không thể lưu chapter.");
    } finally {
      setSubmitPhase("idle");
      setZipReadProgress(0);
      setServerZipProgress(0);
      setServerZipMessage("");
    }
  };

  if (previewMode) {
    return (
      <div className="fixed inset-0 z-50 bg-background flex flex-col">
        <div className="glass-nav flex items-center justify-between px-4 py-3 border-b border-border">
          <div className="flex items-center gap-3">
            <button onClick={() => setPreviewMode(false)} className="p-2 rounded-lg hover:bg-accent text-muted-foreground transition-colors">
              <ArrowLeft className="h-4 w-4" />
            </button>
            <span className="text-sm font-medium text-muted-foreground">Xem trước chương</span>
          </div>
          <span className="text-xs text-muted-foreground">{previewPage + 1} / {pages.length}</span>
        </div>
        <div className="flex-1 overflow-auto flex items-start justify-center py-4 px-2">
          <div className="max-w-2xl w-full space-y-1">
            {pages.map((page, i) => (
              <img key={page.id} src={page.url} alt={`Trang ${i + 1}`} className="w-full rounded" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 pt-20 pb-24 md:pb-16 max-w-4xl">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <Link to={`/studio/manga/${id}/chapters`} className="p-2 rounded-lg hover:bg-accent text-muted-foreground transition-colors">
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <div>
                <h1 className="text-2xl font-bold font-display">{isCreate ? "Tải lên chapter mới" : "Chỉnh sửa chapter"}</h1>
                <p className="text-xs text-muted-foreground mt-0.5">Thêm ảnh và thông tin chapter</p>
              </div>
            </div>
            {pages.length > 0 && !archiveFile && (
              <Button variant="ghost" size="sm" onClick={() => setPreviewMode(true)} disabled={!allDone} className="gap-2">
                <Eye className="h-4 w-4" /> Xem trước
              </Button>
            )}
          </div>

          {/* Metadata form */}
          <section className="glass-card rounded-2xl p-5 mb-6 border border-border">
            <h2 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-primary" /> Thông tin chapter
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <label className="text-[11px] font-medium text-muted-foreground mb-1.5 flex items-center gap-1.5">
                  <Hash className="h-3 w-3" /> Volume
                </label>
                <Input value={volume} onChange={e => setVolume(e.target.value)} placeholder="1" type="number" min={1} disabled={isSubmitting} />
              </div>
              <div>
                <label className="text-[11px] font-medium text-muted-foreground mb-1.5 flex items-center gap-1.5">
                  <Hash className="h-3 w-3" /> Chapter
                </label>
                <Input value={chapterNum} onChange={e => setChapterNum(e.target.value)} placeholder="1" type="number" min={1} disabled={isSubmitting} />
              </div>
              <div className="col-span-2 md:col-span-1">
                <label className="text-[11px] font-medium text-muted-foreground mb-1.5 flex items-center gap-1.5">
                  <Type className="h-3 w-3" /> Tiêu đề
                </label>
                <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="VD: Khởi đầu mới" disabled={isSubmitting} />
              </div>
              <div>
                <label className="text-[11px] font-medium text-muted-foreground mb-1.5 flex items-center gap-1.5">
                  <Calendar className="h-3 w-3" /> Ngày phát hành
                </label>
                <Input type="date" value={releaseDate} onChange={e => setReleaseDate(e.target.value)} disabled={isSubmitting} />
              </div>
            </div>
          </section>

          {/* Upload drop zone */}
          <section className="mb-6">
            <input
              ref={fileInputRef}
              type="file"
              accept={ACCEPTED_EXT}
              multiple
              className="hidden"
              disabled={isSubmitting}
              onChange={e => { if (e.target.files) processFiles(e.target.files); e.target.value = ""; }}
            />
            <div
              onDrop={isSubmitting ? undefined : handleDrop}
              onDragOver={isSubmitting ? undefined : handleDragOver}
              onDragLeave={isSubmitting ? undefined : handleDragLeave}
              onClick={() => { if (isSubmitting) return; replaceIndexRef.current = null; fileInputRef.current?.click(); }}
              className={`
                relative rounded-2xl border-2 border-dashed transition-all duration-300
                flex flex-col items-center justify-center py-14 gap-3
                ${isSubmitting ? "cursor-not-allowed opacity-70" : "cursor-pointer"}
                ${isDraggingOver
                  ? "border-primary bg-primary/10 scale-[1.01]"
                  : "border-border hover:border-primary/40 hover:bg-accent/30"
                }
              `}
            >
              <div className={`p-4 rounded-2xl transition-colors ${isDraggingOver ? "bg-primary/20" : "bg-accent"}`}>
                <Upload className={`h-7 w-7 ${isDraggingOver ? "text-primary" : "text-muted-foreground"}`} />
              </div>
              <div className="text-center">
                <p className="text-sm font-medium text-foreground">
                  {isDraggingOver ? "Thả ảnh vào đây" : "Kéo thả ảnh hoặc nhấn để chọn"}
                </p>
                <p className="text-xs text-muted-foreground mt-1 flex items-center justify-center gap-2">
                  <span>JPG, PNG, WEBP</span>
                  <span className="inline-flex items-center gap-1 text-primary/70"><FileArchive className="h-3 w-3" /> ZIP</span>
                </p>
              </div>
            </div>
          </section>

          {archiveFile && (
            <section className="glass-card rounded-2xl p-4 mb-6 border border-border">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium flex items-center gap-2">
                    <FileArchive className="h-4 w-4 text-primary" /> {archiveFile.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    ZIP sẽ được giải nén thành trang khi lưu chapter. Chưa thể xem trước cho đến khi lưu.
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={() => setArchiveFile(null)}>
                  Xóa ZIP
                </Button>
              </div>
              <p className="text-[11px] text-muted-foreground mt-3">
                Sau khi tạo chapter, trang sẽ chuyển sang màn hình chỉnh sửa để bạn có thể sắp xếp, xóa hoặc thay trang nếu cần.
              </p>
            </section>
          )}

          {isSubmitting && (
            <section className="glass-card rounded-2xl p-4 mb-6 border border-border">
              <div className="flex items-center gap-3">
                <div className="h-5 w-5 rounded-full border-2 border-primary border-t-transparent animate-spin shrink-0" />
                <div>
                  <p className="text-sm font-medium">
                    {submitPhase === "reading-zip"
                      ? "Đang đọc file ZIP..."
                      : submitPhase === "processing-zip"
                        ? "Server đang giải nén ZIP..."
                        : "Đang lưu chapter..."}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {submitPhase === "reading-zip"
                      ? "File lớn có thể mất thêm vài giây trước khi tải lên."
                      : submitPhase === "processing-zip"
                        ? (serverZipMessage || "Đang xử lý trang trên server.")
                        : "Vui lòng đợi trong khi dữ liệu được lưu vào server."}
                  </p>
                </div>
              </div>
              {submitPhase === "reading-zip" && (
                <div className="mt-3">
                  <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
                    <span>Đang đọc ZIP</span>
                    <span>{zipReadProgress}%</span>
                  </div>
                  <Progress value={zipReadProgress} className="h-1.5" />
                </div>
              )}
              {submitPhase === "processing-zip" && (
                <div className="mt-3">
                  <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
                    <span>Server dang xu ly ZIP</span>
                    <span>{serverZipProgress}%</span>
                  </div>
                  <Progress value={serverZipProgress} className="h-1.5" />
                </div>
              )}
            </section>
          )}

          {/* Upload progress */}
          {pages.length > 0 && !allDone && (
            <motion.section initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="glass-card rounded-2xl p-4 mb-6 border border-border">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-muted-foreground">Đang xử lý {pages.filter(p => p.status !== "done").length} ảnh…</span>
                <span className="text-xs font-semibold text-primary">{totalProgress}%</span>
              </div>
              <Progress value={totalProgress} className="h-1.5" />
            </motion.section>
          )}

          {/* Pages preview grid */}
          {pages.length > 0 && !archiveFile && (
            <section className="glass-card rounded-2xl p-5 mb-6 border border-border">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <Image className="h-4 w-4 text-primary" /> Danh sách trang ({pages.length})
                </h2>
                <button onClick={() => setPages([])} disabled={isSubmitting} className="text-xs text-destructive hover:underline disabled:opacity-50">Xóa tất cả</button>
              </div>
              <Reorder.Group axis="y" values={pages} onReorder={setPages} className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
                <AnimatePresence>
                  {pages.map((page, index) => (
                    <Reorder.Item
                      key={page.id}
                      value={page}
                      layout
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      className="relative group aspect-[2/3] rounded-xl overflow-hidden border border-border bg-card cursor-grab active:cursor-grabbing"
                    >
                      {/* Thumbnail */}
                      <img src={page.url} alt={page.name} className="w-full h-full object-cover" />

                      {/* Upload overlay */}
                      {page.status !== "done" && (
                        <div className="absolute inset-0 bg-background/70 backdrop-blur-sm flex flex-col items-center justify-center gap-1.5">
                          <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                          <span className="text-[9px] font-medium text-muted-foreground">
                            {page.status === "compressing" ? "Nén ảnh…" : "Đang tải…"}
                          </span>
                          <span className="text-[10px] font-semibold text-primary">{Math.round(page.progress)}%</span>
                        </div>
                      )}

                      {/* Page number badge */}
                      <div className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-background/80 backdrop-blur text-[9px] font-bold text-foreground">
                        {index + 1}
                      </div>

                      {/* Hover controls */}
                      <div className="absolute inset-0 bg-gradient-to-t from-background/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                        <div className="absolute top-1.5 right-1.5 flex gap-1">
                          <button
                            onClick={(e) => { e.stopPropagation(); if (isSubmitting) return; removePage(page.id); }}
                            className="p-1 rounded-md bg-destructive/90 text-destructive-foreground hover:bg-destructive transition-colors"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                        <div className="absolute bottom-1.5 left-1.5 right-1.5 flex items-center justify-between">
                          <button
                            onClick={(e) => { e.stopPropagation(); if (isSubmitting) return; replacePage(index); }}
                            className="flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-accent/90 backdrop-blur text-[9px] font-medium text-foreground hover:bg-accent transition-colors"
                          >
                            <Replace className="h-2.5 w-2.5" /> Thay
                          </button>
                          <GripVertical className="h-3.5 w-3.5 text-muted-foreground" />
                        </div>
                      </div>

                      {/* File info */}
                      <div className="absolute bottom-0 left-0 right-0 p-1.5 opacity-0 group-hover:opacity-0">
                        <p className="text-[8px] text-muted-foreground truncate">{page.name}</p>
                      </div>
                    </Reorder.Item>
                  ))}
                </AnimatePresence>
              </Reorder.Group>
            </section>
          )}

          {/* Actions */}
          <div className="flex items-center gap-3">
            <Button className="gap-2 accent-gradient" disabled={isSubmitting || ((!archiveFile && pages.length === 0) || !allDone || !chapterNum)} onClick={handleSubmit}>
              <Save className="h-4 w-4" />
              {submitPhase === "reading-zip" ? "Đang đọc ZIP..." : submitPhase === "saving" ? "Đang lưu..." : isCreate ? "Đăng chapter" : "Lưu thay đổi"}
            </Button>
            <Button variant="outline" asChild>
              <Link to={`/studio/manga/${id}/chapters`}>Hủy</Link>
            </Button>
            {archiveFile ? (
              <span className="text-xs text-muted-foreground ml-auto">
                ZIP: {archiveFile.name} · {formatSize(archiveFile.size)}
              </span>
            ) : pages.length > 0 && (
              <span className="text-xs text-muted-foreground ml-auto">
                {pages.length} trang · {formatSize(pages.reduce((s, p) => s + p.compressedSize, 0))}
                {allDone && pages.some(p => p.compressedSize < p.originalSize) && (
                  <span className="text-primary ml-1">
                    (tiết kiệm {Math.round((1 - pages.reduce((s, p) => s + p.compressedSize, 0) / pages.reduce((s, p) => s + p.originalSize, 0)) * 100)}%)
                  </span>
                )}
              </span>
            )}
          </div>
        </motion.div>
      </main>
    </div>
  );
};

export default StudioChapterEdit;
