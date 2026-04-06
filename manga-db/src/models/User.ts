import mongoose from "mongoose"

const UserSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
        index: true
    },
    role: {
        type: String,
        enum: ["user", "creator", "moderator", "admin"],
        default: "user"
    },
    isBanned: {
        type: Boolean,
        default: false
    },
    passwordHash: {
        type: String,
        required: true
    },
    passwordSalt: {
        type: String,
        required: true
    }
}, { timestamps: true })

export default mongoose.model("User", UserSchema)
