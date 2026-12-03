import { connectDb } from "./db";
import { autoSeed } from "./seed";

const g = globalThis as unknown as { __civicloopReady?: Promise<void> };

// Connects to MongoDB (and optionally seeds an empty database) once per server process.
export function ensureReady(): Promise<void> {
  if (!g.__civicloopReady) {
    g.__civicloopReady = (async () => {
      if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET is not set. Copy .env.example to .env.local first.");
      }
      await connectDb();
      if (process.env.AUTO_SEED === "true") await autoSeed();
    })().catch((err) => {
      g.__civicloopReady = undefined;
      throw err;
    });
  }
  return g.__civicloopReady;
}
