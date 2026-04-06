import type { Request, Response, NextFunction, RequestHandler } from "express"
import { type ZodTypeAny } from "zod"

function formatZodError(err: import("zod").ZodError) {
    const flat = err.flatten()
    return {
        formErrors: flat.formErrors,
        fieldErrors: flat.fieldErrors
    }
}

/** Body JSON — trả 400 + chi tiết Zod nếu không hợp lệ. */
export function validateBody(schema: ZodTypeAny): RequestHandler {
    return (req: Request, res: Response, next: NextFunction) => {
        const parsed = schema.safeParse(req.body)
        if (!parsed.success) {
            return res.status(400).json({
                message: "Validation failed",
                issues: formatZodError(parsed.error)
            })
        }
        req.body = parsed.data
        next()
    }
}
