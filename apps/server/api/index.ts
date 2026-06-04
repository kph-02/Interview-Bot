/**
 * Vercel serverless entry — default export is the Express request handler.
 * Root `npm run build` compiles `src/` → `dist/` before this function is bundled.
 */
import { createApp } from "../dist/app.js";

export default createApp();
