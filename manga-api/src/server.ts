import dotenv from "dotenv"
dotenv.config()

import app from "./app.js"
import { connectMongo } from "@manga/db"

const PORT = process.env.PORT || 3000

async function start() {
    if (!process.env.AUTH_SECRET?.trim()) {
        throw new Error("AUTH_SECRET is required")
    }

    await connectMongo()

    app.listen(PORT, () => {
        console.log(`Server running at http://localhost:${PORT}`)
    })

}

start()