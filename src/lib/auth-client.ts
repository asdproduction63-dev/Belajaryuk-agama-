import { createAuthClient } from "better-auth/react";

// Klien Better Auth untuk browser (form masuk, tombol keluar). Memanggil /api/auth/* di asal
// yang sama, jadi tidak perlu baseURL.
export const authClient = createAuthClient();
