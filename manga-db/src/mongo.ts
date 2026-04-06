import mongoose from "mongoose"

const MONGO_DEFAULT = "mongodb://127.0.0.1:27017/manga"

let mongoLogsAttached = false

function attachMongoLogsOnce() {
    if (mongoLogsAttached) {
        return
    }
    mongoLogsAttached = true
    ;(mongoose.connection as unknown as import("node:events").EventEmitter).on(
        "disconnected",
        () => {
            console.warn(
                "[mongo] disconnected (tiến trình mongod có thể crash, restart, hoặc hết kết nối tạm thời)"
            )
        }
    )
    ;(mongoose.connection as unknown as import("node:events").EventEmitter).on("reconnected", () => {
        console.log("[mongo] reconnected")
    })
}

function readIntEnv(name: string, fallback: number) {
    const raw = process.env[name]
    if (raw === undefined || raw === "") {
        return fallback
    }
    const n = Number(raw)
    return Number.isFinite(n) && n > 0 ? n : fallback
}

function getMongoUri() {
    return process.env.MONGO_URI?.trim() || MONGO_DEFAULT
}

function getConnectionOptions(): mongoose.ConnectOptions {
    return {
        maxPoolSize: readIntEnv("MONGO_MAX_POOL_SIZE", 25),
        minPoolSize: readIntEnv("MONGO_MIN_POOL_SIZE", 1),
        serverSelectionTimeoutMS: readIntEnv("MONGO_SERVER_SELECTION_MS", 15_000),
        connectTimeoutMS: readIntEnv("MONGO_CONNECT_TIMEOUT_MS", 15_000),
        socketTimeoutMS: readIntEnv("MONGO_SOCKET_TIMEOUT_MS", 120_000),
        retryWrites: true,
        /** Giữ socket sống, giảm “treo” sau idle dài khi crawl qua đêm */
        heartbeatFrequencyMS: readIntEnv("MONGO_HEARTBEAT_MS", 10_000)
    } as mongoose.ConnectOptions
}

/**
 * Kết nối Mongo (idempotent). Crawl/API gọi một lần lúc đầu; khi rớt mạng dùng `mongoOp` + gọi lại connect.
 *
 * ECONNREFUSED = không ai lắng nghe 27017 (mongod tắt/crash), không nhất thiết do máy sleep.
 */
export async function connectMongo() {
    attachMongoLogsOnce()
    const mongoUri = getMongoUri()

    if (mongoose.connection.readyState === 1) {
        return
    }

    await mongoose.connect(mongoUri, getConnectionOptions())
    console.log("MongoDB connected")
}

function sleep(ms: number) {
    return new Promise((r) => setTimeout(r, ms))
}

/** Đảm bảo có thể gửi query (connected hoặc đang connecting thì chờ). */
async function ensureMongoReady() {
    const s = mongoose.connection.readyState
    if (s === 1) {
        return
    }
    const uri = getMongoUri()
    const opts = getConnectionOptions()
    if (s === 2) {
        const deadline = Date.now() + 30_000
        while (mongoose.connection.readyState === 2 && Date.now() < deadline) {
            await sleep(100)
        }
        if (mongoose.connection.readyState === 1) {
            return
        }
        throw new Error("Mongo connecting timeout (30s)")
    }
    await mongoose.connect(uri, opts)
}

function isTransientMongoError(err: unknown): boolean {
    if (err == null || typeof err !== "object") {
        return false
    }
    const e = err as { name?: string; message?: string }
    const name = e.name || ""
    const msg = String(e.message || "")
    if (
        name === "MongoNetworkError" ||
        name === "MongoServerSelectionError" ||
        name === "MongoPoolClearedError" ||
        name === "PoolClosedError"
    ) {
        return true
    }
    if (
        msg.includes("ECONNREFUSED") ||
        msg.includes("ENOTFOUND") ||
        msg.includes("ETIMEDOUT") ||
        msg.includes("ECONNRESET") ||
        msg.includes("socket") ||
        msg.includes("Server selection timed out")
    ) {
        return true
    }
    return false
}

/**
 * Thao tác DB cho job dài: tự reconnect + retry khi lỗi mạng/Mongo tạm (mongod restart, pool clear, v.v.).
 */
export async function mongoOp<T>(label: string, fn: () => Promise<T>): Promise<T> {
    const maxRetries = readIntEnv("MONGO_OP_MAX_RETRIES", 8)
    const baseMs = readIntEnv("MONGO_RETRY_BASE_MS", 3000)
    let last: unknown

    for (let i = 0; i < maxRetries; i += 1) {
        try {
            await ensureMongoReady()
            return await fn()
        } catch (err) {
            last = err
            const retryable = isTransientMongoError(err)
            if (!retryable || i === maxRetries - 1) {
                throw err
            }
            const delay = Math.min(baseMs * 2 ** i, 120_000)
            console.warn(
                `[mongo] ${label}: ${(err as Error).message} — chờ ${delay}ms rồi thử lại (${i + 1}/${maxRetries})`
            )
            await sleep(delay)
            try {
                await ensureMongoReady()
            } catch {
                /* vòng sau thử lại */
            }
        }
    }

    throw last
}
