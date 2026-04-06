import express from "express"
import { login, logout, me, register } from "../controllers/auth.controller.js"
import { postPresence } from "../controllers/presence.controller.js"
import { optionalAuth, requireAuth } from "../middleware/auth.middleware.js"
import { validateBody } from "../../middleware/validate.middleware.js"
import { loginBodySchema, registerBodySchema } from "../../validation/auth.schemas.js"

const router = express.Router()

router.post("/auth/register", validateBody(registerBodySchema), register)
router.post("/auth/login", validateBody(loginBodySchema), login)
router.post("/auth/logout", requireAuth, logout)
router.get("/auth/me", requireAuth, me)
router.post("/presence", optionalAuth, postPresence)

export default router
