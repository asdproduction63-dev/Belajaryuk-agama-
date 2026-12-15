import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";

// Semua endpoint Better Auth: /api/auth/sign-in/email, /api/auth/sign-out,
// /api/auth/get-session, /api/auth/change-password, dan seterusnya.
export const { GET, POST } = toNextJsHandler(auth);
