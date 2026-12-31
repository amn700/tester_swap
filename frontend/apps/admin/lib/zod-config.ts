import { z } from "zod"

// Zod tests whether it may use eval, which our CSP blocks and Chrome reports.
// Import this before creating any schema.
z.config({ jitless: true })
