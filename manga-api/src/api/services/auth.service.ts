import crypto from "node:crypto"
import { User } from "@manga/db"

const TOKEN_EXPIRES_IN_MS = 1000 * 60 * 60 * 24 * 7

export type AuthRole = "user" | "creator" | "moderator" | "admin"

type RegisterInput = {
    name: string
    email: string
    password: string
    role?: AuthRole
}

type LoginInput = {
    email: string
    password: string
}

function base64url(input: string) {
    return Buffer.from(input)
        .toString("base64")
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/g, "")
}

export function hashPassword(password: string, salt?: string) {
    const passwordSalt = salt || crypto.randomBytes(16).toString("hex")
    const passwordHash = crypto.scryptSync(password, passwordSalt, 64).toString("hex")
    return { passwordHash, passwordSalt }
}

function comparePassword(password: string, salt: string, expectedHash: string) {
    const { passwordHash } = hashPassword(password, salt)
    return crypto.timingSafeEqual(Buffer.from(passwordHash), Buffer.from(expectedHash))
}

function getTokenSecret() {
    const secret = process.env.AUTH_SECRET?.trim()

    if (!secret) {
        throw new Error("AUTH_SECRET is required")
    }

    return secret
}

function signToken(payload: Record<string, unknown>) {
    const body = {
        ...payload,
        exp: Date.now() + TOKEN_EXPIRES_IN_MS
    }
    const encodedPayload = base64url(JSON.stringify(body))
    const signature = crypto
        .createHmac("sha256", getTokenSecret())
        .update(encodedPayload)
        .digest("base64")
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/g, "")

    return `${encodedPayload}.${signature}`
}

export function sanitizeUser(user: any) {
    return {
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role
    }
}

/** Tạo tài khoản từ admin (không phát token). */
export async function createUserAccount({
    name,
    email,
    password,
    role = "user"
}: RegisterInput) {
    if (!name?.trim()) {
        throw new Error("Name is required")
    }

    if (!email?.trim()) {
        throw new Error("Email is required")
    }

    const pwd = String(password ?? "")

    if (pwd.length < 6) {
        throw new Error("Password must be at least 6 characters")
    }

    const allowed: AuthRole[] = ["user", "creator", "moderator", "admin"]
    const r = role && allowed.includes(role) ? role : "user"

    const normalizedEmail = email.trim().toLowerCase()
    const existingUser = await User.findOne({ email: normalizedEmail })

    if (existingUser) {
        throw new Error("Email already in use")
    }

    const { passwordHash, passwordSalt } = hashPassword(pwd)

    return User.create({
        name: name.trim(),
        email: normalizedEmail,
        role: r,
        passwordHash,
        passwordSalt,
        isBanned: false
    })
}

export async function registerUser({ name, email, password, role = "user" }: RegisterInput) {
    const normalizedEmail = email.trim().toLowerCase()
    const existingUser = await User.findOne({ email: normalizedEmail })

    if (existingUser) {
        throw new Error("Email already in use")
    }

    const { passwordHash, passwordSalt } = hashPassword(password)

    const user = await User.create({
        name: name.trim(),
        email: normalizedEmail,
        role,
        passwordHash,
        passwordSalt
    })

    const sanitizedUser = sanitizeUser(user)

    return {
        user: sanitizedUser,
        token: signToken(sanitizedUser)
    }
}

export async function loginUser({ email, password }: LoginInput) {
    const normalizedEmail = email.trim().toLowerCase()
    const user = await User.findOne({ email: normalizedEmail })

    if (!user || !comparePassword(password, user.passwordSalt, user.passwordHash)) {
        throw new Error("Invalid email or password")
    }

    if (user.isBanned) {
        throw new Error("User is banned")
    }

    const sanitizedUser = sanitizeUser(user)

    return {
        user: sanitizedUser,
        token: signToken(sanitizedUser)
    }
}

export async function getUserById(id: string) {
    const user = await User.findById(id)

    if (!user) {
        return null
    }

    return sanitizeUser(user)
}
