import express from "express"
import cors from "cors"
import helmet from "helmet"
import path from "node:path"
import { fileURLToPath } from "node:url"

import mangaRoutes from "./api/routes/manga.routes.js"
import genreRoutes from "./api/routes/genre.routes.js"
import chapterRoutes from "./api/routes/chapter.routes.js"
import authRoutes from "./api/routes/auth.routes.js"
import managementRoutes from "./api/routes/management.routes.js"
import { apiRateLimiter, uploadsRateLimiter } from "./middleware/rateLimit.middleware.js"
import { signedUploadGate } from "./middleware/signedUpload.middleware.js"
import { ipBlocklist } from "./middleware/ipBlocklist.middleware.js"

const app = express()
const __dirname = path.dirname(fileURLToPath(import.meta.url))

if (process.env.TRUST_PROXY === "1" || process.env.TRUST_PROXY === "true") {
    app.set("trust proxy", 1)
}

app.use(ipBlocklist)

app.use(
    helmet({
        contentSecurityPolicy: false,
        crossOriginResourcePolicy: { policy: "cross-origin" }
    })
)

app.get("/health", (_req, res) => {
    res.set("Cache-Control", "no-store")
    res.json({
        ok: true,
        uptime: process.uptime(),
        time: new Date().toISOString()
    })
})

const allowedOrigins = (process.env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)

if (allowedOrigins.length > 0) {
    app.use(
        cors({
            origin: (origin, callback) => {
                if (!origin || allowedOrigins.includes(origin)) {
                    return callback(null, true)
                }
                return callback(null, false)
            },
            credentials: true
        })
    )
} else {
    app.use(cors())
}
app.use(express.json({ limit: "50mb" }))

app.use("/uploads", signedUploadGate, uploadsRateLimiter, express.static(path.resolve(__dirname, "../uploads")))

app.use("/api", apiRateLimiter)
app.use("/api", mangaRoutes)
app.use("/api", genreRoutes)
app.use("/api", chapterRoutes)
app.use("/api", authRoutes)
app.use("/api", managementRoutes)

app.use((error: any, _req: any, res: any, _next: any) => {
  if (error?.name === "CastError") {
    return res.status(400).json({ message: "Invalid identifier" })
  }

  if (error?.code === 11000) {
    return res.status(400).json({ message: "Duplicate resource" })
  }

  console.error(error)
  return res.status(500).json({ message: error?.message || "Internal server error" })
})

export default app