import fs from "fs-extra"
import nodePath from "node:path"
import { env } from "../config/env.js"
import { http } from "./http.js"

let adaptivePenaltyMs = 0

async function waitAdaptivePenalty() {
    if (adaptivePenaltyMs <= 0) return
    await new Promise((resolve) => setTimeout(resolve, adaptivePenaltyMs))
}

function increaseAdaptivePenalty() {
    adaptivePenaltyMs = Math.min(env.adaptivePenaltyMaxMs, adaptivePenaltyMs + env.adaptivePenaltyStepMs)
}

function decreaseAdaptivePenalty() {
    adaptivePenaltyMs = Math.max(0, adaptivePenaltyMs - env.adaptivePenaltyRecoverMs)
}

export async function downloadImage(
    url: string,
    outputPath: string,
    retries = env.imageRetryCount
) {
    const fileStats = await fs.stat(outputPath).catch(() => null)
    if (fileStats && fileStats.size > 0) {
        return
    }

    for (let i = 1; i <= retries; i++) {

        try {
            const tempPath = `${outputPath}.part`
            await waitAdaptivePenalty()

            const res = await http({
                url,
                responseType: "stream",
                timeout: 20000,
                headers: {
                    "User-Agent": "Mozilla/5.0",
                    "Referer": "https://mollymax.co.uk/",
                    "Accept": "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8"
                }
            })

            await fs.ensureDir(nodePath.dirname(outputPath))

            const writer = fs.createWriteStream(tempPath)

            res.data.pipe(writer)

            await new Promise<void>((resolve, reject) => {

                writer.on("finish", resolve)
                writer.on("error", reject)

            })

            const tempStats = await fs.stat(tempPath)
            if (tempStats.size === 0) {
                throw new Error(`Empty image downloaded: ${url}`)
            }

            await fs.move(tempPath, outputPath, { overwrite: true })
            decreaseAdaptivePenalty()

            return

        } catch (err) {
            await fs.remove(`${outputPath}.part`).catch(() => undefined)
            increaseAdaptivePenalty()

            if (i === retries) {
                console.error("Download failed:", url)
                throw err
            }

            const delayMs = Math.min(5000, 500 * (2 ** (i - 1)))
            await new Promise(r => setTimeout(r, delayMs))

        }

    }

}