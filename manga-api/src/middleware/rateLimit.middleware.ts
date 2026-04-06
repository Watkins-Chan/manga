import type { Request, Response, NextFunction } from "express"

type Bucket = { count: number; resetAt: number }

const buckets = new Map<string, Bucket>()

function parsePositiveInt(value: string | undefined, fallback: number): number {
    const n = parseInt(value || "", 10)
    return Number.isFinite(n) && n > 0 ? n : fallback
}

/**
 * Giới hạn số request / IP (hoặc key tùy chỉnh) trong một cửa sổ thời gian.
 * Lưu in-memory — deploy nhiều instance cần Redis/sticky session hoặc rate limit ở nginx.
 */
export function rateLimit(options: {
    windowMs: number
    max: number
    key?: (req: Request) => string
}) {
    const { windowMs, max, key = (req) => req.ip || "unknown" } = options

    return function rateLimitMiddleware(req: Request, res: Response, next: NextFunction) {
        if (req.method === "OPTIONS") {
            return next()
        }

        const k = key(req)
        const now = Date.now()
        let b = buckets.get(k)
        if (!b || now >= b.resetAt) {
            b = { count: 0, resetAt: now + windowMs }
            buckets.set(k, b)
        }

        b.count += 1

        const remaining = Math.max(0, max - b.count)
        res.setHeader("X-RateLimit-Limit", String(max))
        res.setHeader("X-RateLimit-Remaining", String(remaining))
        res.setHeader("X-RateLimit-Reset", String(Math.ceil(b.resetAt / 1000)))

        if (b.count > max) {
            return res.status(429).json({ message: "Too many requests. Please try again later." })
        }

        return next()
    }
}

setInterval(() => {
    const now = Date.now()
    for (const [k, b] of buckets) {
        if (now > b.resetAt + 60_000) {
            buckets.delete(k)
        }
    }
}, 120_000).unref()

const apiWindowMs = parsePositiveInt(process.env.RATE_LIMIT_API_WINDOW_MS, 15 * 60 * 1000)
const apiMax = parsePositiveInt(process.env.RATE_LIMIT_API_MAX, 800)

const uploadWindowMs = parsePositiveInt(process.env.RATE_LIMIT_UPLOAD_WINDOW_MS, 60 * 1000)
const uploadMax = parsePositiveInt(process.env.RATE_LIMIT_UPLOAD_MAX, 500)

/** JSON API — catalog, chapter metadata, auth, … */
export const apiRateLimiter = rateLimit({
    windowMs: apiWindowMs,
    max: apiMax
})

/** Ảnh chapter trên /uploads — thường bị crawl nhiều request */
export const uploadsRateLimiter = rateLimit({
    windowMs: uploadWindowMs,
    max: uploadMax
})
