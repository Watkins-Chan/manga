import { getUserById, loginUser, registerUser } from "../services/auth.service.js"

export async function register(req: any, res: any) {
    try {
        const { name, email, password } = req.body || {}

        const data = await registerUser({ name, email, password, role: "user" })
        res.status(201).json(data)
    } catch (error: any) {
        res.status(400).json({
            message: error.message || "Registration failed"
        })
    }
}

export async function login(req: any, res: any) {
    try {
        const { email, password } = req.body || {}

        const data = await loginUser({ email, password })
        res.json(data)
    } catch (error: any) {
        res.status(401).json({
            message: error.message || "Login failed"
        })
    }
}

export async function logout(req: any, res: any) {
    res.json({
        success: true,
        message: "Logged out"
    })
}

export async function me(req: any, res: any) {
    const auth = req.auth

    if (!auth?.id) {
        return res.status(401).json({
            message: "Unauthorized"
        })
    }

    const user = await getUserById(auth.id)

    if (!user) {
        return res.status(404).json({
            message: "User not found"
        })
    }

    res.json({ user })
}
