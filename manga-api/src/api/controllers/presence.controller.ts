import { UserPresence } from "@manga/db"

const MAX_PATH = 512
const MAX_TITLE = 240
const MAX_UA = 512
const MAX_ANON = 64

/** UUID hoặc chuỗi an toàn do client tạo (localStorage). */
const ANON_ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function clientIp(req: any) {
    const forwarded = req.headers["x-forwarded-for"]
    if (typeof forwarded === "string" && forwarded.trim()) {
        return forwarded.split(",")[0].trim().slice(0, 64)
    }
    if (typeof forwarded === "object" && forwarded?.[0]) {
        return String(forwarded[0]).trim().slice(0, 64)
    }
    return String(req.ip || req.socket?.remoteAddress || "").slice(0, 64)
}

function normalizeAnonymousId(raw: unknown): string {
    if (typeof raw !== "string") return ""
    const s = raw.trim().slice(0, MAX_ANON)
    if (!ANON_ID_RE.test(s)) return ""
    return s
}

/**
 * Đã đăng nhập: Bearer hợp lệ → cập nhật theo user (xóa bản ghi khách trùng anonymousId nếu gửi kèm).
 * Chưa đăng nhập: bắt buộc anonymousId (UUID) trong body.
 */
export async function postPresence(req: any, res: any) {
    try {
        const userId = req.auth?.id
        const rawPath = req.body?.path
        const rawTitle = req.body?.title
        const path =
            typeof rawPath === "string" ? rawPath.trim().slice(0, MAX_PATH) : ""
        const title =
            typeof rawTitle === "string" ? rawTitle.trim().slice(0, MAX_TITLE) : ""
        const userAgent = String(req.headers["user-agent"] || "").slice(0, MAX_UA)
        const ip = clientIp(req)
        const pathVal = path || "/"

        if (userId) {
            const mergeAnon = normalizeAnonymousId(req.body?.anonymousId)
            if (mergeAnon) {
                await UserPresence.deleteMany({ anonymousId: mergeAnon })
            }

            await UserPresence.findOneAndUpdate(
                { user: userId },
                {
                    $set: {
                        user: userId,
                        path: pathVal,
                        title,
                        userAgent,
                        ip
                    },
                    $unset: { anonymousId: "" }
                },
                { upsert: true, returnDocument: "after" }
            )

            res.json({ ok: true })
            return
        }

        const anonymousId = normalizeAnonymousId(req.body?.anonymousId)
        if (!anonymousId) {
            return res.status(400).json({
                message: "anonymousId (UUID) is required when not logged in"
            })
        }

        await UserPresence.findOneAndUpdate(
            { anonymousId },
            {
                $set: {
                    anonymousId,
                    path: pathVal,
                    title,
                    userAgent,
                    ip
                },
                $unset: { user: "" }
            },
            { upsert: true, returnDocument: "after" }
        )

        res.json({ ok: true })
    } catch (error: any) {
        res.status(500).json({
            message: error?.message || "Presence update failed"
        })
    }
}

const DEFAULT_ONLINE_MINUTES = 3

/** Admin: phiên có heartbeat gần đây (đăng nhập + khách). */
export async function getAdminPresence(req: any, res: any) {
    try {
        const minutes = Math.min(
            30,
            Math.max(1, Number(req.query?.minutes) || DEFAULT_ONLINE_MINUTES)
        )
        const since = new Date(Date.now() - minutes * 60 * 1000)

        const rows = await UserPresence.find({ updatedAt: { $gte: since } })
            .sort({ updatedAt: -1 })
            .populate("user", "name email role isBanned")
            .lean()

        const items: any[] = []

        for (const r of rows as any[]) {
            if (r.user) {
                items.push({
                    kind: "user",
                    userId: String(r.user._id),
                    guestId: null,
                    name: r.user.name,
                    email: r.user.email,
                    role: r.user.role,
                    isBanned: Boolean(r.user.isBanned),
                    path: r.path,
                    title: r.title || "",
                    lastSeenAt: r.updatedAt,
                    userAgent: r.userAgent || "",
                    ip: r.ip || ""
                })
            } else if (r.anonymousId) {
                items.push({
                    kind: "guest",
                    userId: null,
                    guestId: r.anonymousId,
                    name: "Khách",
                    email: "",
                    role: "guest",
                    isBanned: false,
                    path: r.path,
                    title: r.title || "",
                    lastSeenAt: r.updatedAt,
                    userAgent: r.userAgent || "",
                    ip: r.ip || ""
                })
            }
        }

        res.json({
            items,
            onlineWithinMinutes: minutes
        })
    } catch (error: any) {
        res.status(500).json({
            message: error?.message || "Failed to load presence"
        })
    }
}
