import mongoose from "mongoose"

/**
 * Một bản ghi / phiên: user đăng nhập (user) hoặc khách (anonymousId).
 * Không ghi hai trường cùng lúc — ưu tiên user khi đã đăng nhập.
 */
const UserPresenceSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            sparse: true,
            unique: true
        },
        anonymousId: {
            type: String,
            sparse: true,
            unique: true,
            trim: true
        },
        path: { type: String, default: "" },
        title: { type: String, default: "" },
        userAgent: { type: String, default: "" },
        ip: { type: String, default: "" }
    },
    { timestamps: true }
)

UserPresenceSchema.index({ updatedAt: -1 })

export default mongoose.model("UserPresence", UserPresenceSchema)
