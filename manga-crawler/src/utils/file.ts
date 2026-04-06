import fs from "fs-extra";
import path from "path";
import { env } from "../config/env.js";

export async function ensureOutputDir() {
    await fs.ensureDir(path.join(process.cwd(), env.outputDir));
}

export async function saveJson(fileName: string, data: unknown) {
    if (!env.crawlSaveOutputJson) {
        return;
    }
    await ensureOutputDir();
    const filePath = path.join(process.cwd(), env.outputDir, fileName);
    await fs.writeJson(filePath, data, { spaces: 2 });
    console.log(`Saved: ${filePath}`);
}

export async function readJsonIfExists<T>(fileName: string): Promise<T | null> {
    if (!env.crawlSaveOutputJson) {
        return null;
    }
    const filePath = path.join(process.cwd(), env.outputDir, fileName);
    const exists = await fs.pathExists(filePath);
    if (!exists) return null;
    return fs.readJson(filePath);
}

export async function removeOutputFile(fileName: string) {
    if (!env.crawlSaveOutputJson) {
        return;
    }
    const filePath = path.join(process.cwd(), env.outputDir, fileName);
    if (!(await fs.pathExists(filePath))) {
        return;
    }
    await fs.remove(filePath);
}