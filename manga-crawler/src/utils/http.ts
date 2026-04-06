import axios from "axios";
import { env } from "../config/env.js";
import nodeHttp from "node:http";
import nodeHttps from "node:https";

const httpAgent = new nodeHttp.Agent({ keepAlive: true, maxSockets: 50 });
const httpsAgent = new nodeHttps.Agent({ keepAlive: true, maxSockets: 50 });

export const http = axios.create({
    timeout: env.timeoutMs,
    httpAgent,
    httpsAgent,
    headers: {
        "User-Agent": "Mozilla/5.0",
        Accept: "text/html,application/xhtml+xml",
        Referer: `${env.baseUrl}/`
    }
});

export async function getHtml(url: string, retries = 3): Promise<string> {
    let lastError: unknown;

    for (let i = 1; i <= retries; i++) {
        try {
            const { data } = await http.get<string>(url, {
                responseType: "text"
            });
            return data;
        } catch (error) {
            lastError = error;
            if (i < retries) {
                const delayMs = Math.min(5000, 500 * (2 ** (i - 1)));
                await new Promise(resolve => setTimeout(resolve, delayMs));
            }
        }
    }

    throw lastError;
}