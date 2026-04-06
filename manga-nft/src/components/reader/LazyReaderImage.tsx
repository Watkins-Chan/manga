import { useEffect, useRef, useState } from "react";

type LazyReaderImageProps = {
  src: string;
  alt: string;
  className?: string;
  /** Luôn render ảnh (không chờ viewport) — trang đầu hoặc chế độ paged */
  priority?: boolean;
  /** Khoảng “mở rộng” viewport để bắt đầu tải trước khi cuộn tới (px) */
  rootMarginPx?: number;
  /** Chiều cao tối thiểu placeholder trước khi có ảnh */
  placeholderMinHeight?: string;
};

/**
 * Chỉ gắn src / bắt đầu tải ảnh khi gần viewport — tránh mở chapter là bắn hàng chục request cùng lúc.
 */
export function LazyReaderImage({
  src,
  alt,
  className = "w-full",
  priority = false,
  rootMarginPx = 480,
  placeholderMinHeight = "min-h-[45vh]",
}: LazyReaderImageProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [shouldLoad, setShouldLoad] = useState(priority);

  useEffect(() => {
    if (priority || shouldLoad) {
      return;
    }
    const el = hostRef.current;
    if (!el) {
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShouldLoad(true);
          obs.disconnect();
        }
      },
      { root: null, rootMargin: `${rootMarginPx}px 0px`, threshold: 0 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [priority, shouldLoad, rootMarginPx]);

  return (
    <div
      ref={hostRef}
      className="relative [content-visibility:auto] [contain-intrinsic-size:auto_65vh]"
    >
      {shouldLoad ? (
        <img
          src={src}
          alt={alt}
          className={className}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          fetchpriority={priority ? "high" : "low"}
        />
      ) : (
        <div
          className={`${placeholderMinHeight} w-full bg-muted/25 animate-pulse rounded-sm`}
          aria-hidden
        />
      )}
    </div>
  );
}
