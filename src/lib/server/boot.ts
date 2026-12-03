import { autoSeed } from "./seed";
import { connectStore } from "./store";

const g = globalThis as unknown as { __civicloopReady?: Promise<void> };

// Loads the data files (and optionally seeds an empty store) once per server process.
export function ensureReady(): Promise<void> {
  if (!g.__civicloopReady) {
    g.__civicloopReady = (async () => {
      if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET is not set. Copy .env.example to .env.local first.");
      }
      connectStore(process.env.DATA_DIR || "./data");
      if (process.env.AUTO_SEED === "true") await autoSeed();
    })().catch((err) => {
      g.__civicloopReady = undefined;
      throw err;
    });
  }
  return g.__civicloopReady;
}
