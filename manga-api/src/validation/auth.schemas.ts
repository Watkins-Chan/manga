import { z } from "zod"

export const registerBodySchema = z.object({
    name: z.string().trim().min(1, "Name required").max(200),
    email: z.string().trim().email("Invalid email").max(320),
    password: z.string().min(6, "Password at least 6 characters").max(500)
})

export const loginBodySchema = z.object({
    email: z.string().trim().email("Invalid email").max(320),
    password: z.string().min(1, "Password required").max(500)
})
