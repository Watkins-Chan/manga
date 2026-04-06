import crypto from "node:crypto"

function getTokenSecret() {
    const secret = process.env.AUTH_SECRET?.trim()

    if (!secret) {
        throw new Error("AUTH_SECRET is required")
    }

    return secret
}

function decodeBase64url(value: string) {
    const normalized = value.replace(/-/g, "+").replace(/_/g, "/")
    const padding = normalized.length % 4 === 0 ? "" : "=".repeat(4 - (normalized.length % 4))
    return Buffer.from(`${normalized}${padding}`, "base64").toString("utf8")
}

export function verifyToken(token: string) {
    const [payloadPart, signaturePart] = token.split(".")

    if (!payloadPart || !signaturePart) {
        throw new Error("Invalid token")
    }

    const expectedSignature = crypto
        .createHmac("sha256", getTokenSecret())
        .update(payloadPart)
        .digest("base64")
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/g, "")

    if (expectedSignature !== signaturePart) {
        throw new Error("Invalid token signature")
    }

    const payload = JSON.parse(decodeBase64url(payloadPart))

    if (!payload.exp || Number(payload.exp) < Date.now()) {
        throw new Error("Token expired")
    }

    return payload
}

/** Có Bearer hợp lệ → req.auth; sai/missing token → req.auth = null (không trả 401). */
export function optionalAuth(req: any, _res: any, next: any) {
    req.auth = null
    try {
        const header = req.headers.authorization || ""
        const token = header.startsWith("Bearer ") ? header.slice(7) : ""
        if (token) {
            req.auth = verifyToken(token)
        }
    } catch {
        req.auth = null
    }
    next()
}

export function requireAuth(req: any, res: any, next: any) {
    try {
        const header = req.headers.authorization || ""
        const token = header.startsWith("Bearer ") ? header.slice(7) : ""

        if (!token) {
            return res.status(401).json({
                message: "Unauthorized"
            })
        }

        req.auth = verifyToken(token)
        next()
    } catch (error: any) {
        return res.status(401).json({
            message: error.message || "Unauthorized"
        })
    }
}

export function requireRole(allowedRoles: string[]) {
    return (req: any, res: any, next: any) => {
        if (!req.auth || !allowedRoles.includes(req.auth.role)) {
            return res.status(403).json({
                message: "Forbidden"
            })
        }

        next()
    }
}
