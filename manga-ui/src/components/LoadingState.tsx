import { Skeleton } from "@/components/ui/skeleton";

export function PageMessage({ message, tone = "muted" }: { message: string; tone?: "muted" | "error" }) {
  return (
    <p className={`py-16 text-center text-sm ${tone === "error" ? "text-destructive" : "text-muted-foreground"}`}>
      {message}
    </p>
  );
}

export function MangaGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="overflow-hidden rounded-xl glass-card">
          <Skeleton className="aspect-[2/3] w-full rounded-none" />
          <div className="space-y-2 p-3">
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-3 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function MangaListSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="flex items-center gap-3 rounded-xl glass-card p-3">
          <Skeleton className="h-16 w-11 shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function LatestListSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="space-y-1.5">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="flex items-center gap-3 rounded-xl bg-card p-3">
          <Skeleton className="h-14 w-10 shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-3 w-1/3" />
          </div>
          <Skeleton className="h-6 w-12" />
        </div>
      ))}
    </div>
  );
}

export function MangaDetailSkeleton() {
  return (
    <div className="min-h-screen bg-background">
      <div className="relative h-48 overflow-hidden md:h-64">
        <Skeleton className="h-full w-full rounded-none" />
      </div>
      <div className="container mx-auto px-4 -mt-28 relative">
        <div className="flex flex-col gap-6 md:flex-row">
          <Skeleton className="w-40 h-60 md:w-56 md:h-80 shrink-0" />
          <div className="flex-1 space-y-4">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-10 w-2/3" />
            <Skeleton className="h-20 w-full max-w-md" />
            <Skeleton className="h-24 w-full max-w-2xl" />
            <div className="flex gap-2">
              <Skeleton className="h-10 w-28" />
              <Skeleton className="h-10 w-28" />
            </div>
            <Skeleton className="h-64 w-full rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}
