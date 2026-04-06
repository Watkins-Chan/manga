import express from "express"
import { getGenres } from "../controllers/genre.controller.js"

const router = express.Router()

router.get("/genres", getGenres)

export default router