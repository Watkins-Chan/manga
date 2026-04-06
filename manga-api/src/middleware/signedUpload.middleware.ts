import type { Request, Response, NextFunction } from "express"
import { verifyUploadSignature } from "../lib/uploadUrlSign.js"

/**
 * Chỉ cho phép GET/HEAD file /uploads kèm ?sig=&exp= hợp lệ.
 */
export function signedUploadGate(req: Request, res: Response, next: NextFunction) {
    if (req.method !== "GET" && req.method !== "HEAD") {
        return next()
    }

    const pathPart = (req.url.split("?")[0] || "").trim()
    if (!pathPart || pathPart === "/") {
        return res.status(404).end()
    }

    const fullPath = "/uploads" + (pathPart.startsWith("/") ? pathPart : `/${pathPart}`)

    // Chỉ bắt buộc chữ ký cho ảnh chapter (bìa manga / avatar upload khác vẫn truy cập như cũ).
    if (!fullPath.includes("/uploads/chapters/")) {
        return next()
    }

    const sig = typeof req.query.sig === "string" ? req.query.sig : ""
    const exp = typeof req.query.exp === "string" ? req.query.exp : ""

    if (!sig || !exp || !verifyUploadSignature(fullPath, sig, exp)) {
        return res.status(403).json({ message: "Invalid or expired image URL" })
    }

    return next()
}
