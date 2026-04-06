import express from "express"
import { readChapter } from "../controllers/chapter.controller.js"

const router = express.Router()

router.get("/chapters/:id", readChapter)

export default router