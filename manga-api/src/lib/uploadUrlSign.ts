import crypto from "node:crypto"

function signingSecret(): string {
    const s = (process.env.URL_SIGN_SECRET || process.env.AUTH_SECRET || "").trim()
    if (!s) {
        throw new Error("URL_SIGN_SECRET or AUTH_SECRET is required for signed uploads")
    }
    return s
}

/**
 * Ký URL tĩnh dưới /uploads — query ?sig=&exp= (Unix seconds).
 */
export function signUploadPath(pathOnly: string, ttlSeconds: number): string {
    const normalized = pathOnly.split("?")[0].trim()
    if (!normalized.startsWith("/uploads/")) {
        return pathOnly
    }

    const exp = Math.floor(Date.now() / 1000) + Math.max(60, ttlSeconds)
    const payload = `${exp}:${normalized}`
    const sig = crypto.createHmac("sha256", signingSecret()).update(payload).digest("hex")

    return `${normalized}?sig=${sig}&exp=${exp}`
}

export function verifyUploadSignature(pathOnly: string, sig: string, expParam: string): boolean {
    try {
        const exp = parseInt(expParam, 10)
        if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) {
            return false
        }

        const normalized = pathOnly.split("?")[0].trim()
        if (!normalized.startsWith("/uploads/")) {
            return false
        }

        const payload = `${exp}:${normalized}`
        const expected = crypto.createHmac("sha256", signingSecret()).update(payload).digest("hex")

        if (sig.length !== expected.length) {
            return false
        }

        return crypto.timingSafeEqual(Buffer.from(sig, "utf8"), Buffer.from(expected, "utf8"))
    } catch {
        return false
    }
}
