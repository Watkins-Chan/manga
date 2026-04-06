import type { Request, Response, NextFunction } from "express"

const blocked = new Set(
    (process.env.BLOCKED_IPS || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
)

export function ipBlocklist(req: Request, res: Response, next: NextFunction) {
    if (blocked.size === 0) {
        return next()
    }

    const ip = req.ip || req.socket.remoteAddress || ""

    if (blocked.has(ip)) {
        return res.status(403).json({ message: "Access denied" })
    }

    return next()
}
