import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

// Import after env is loaded: storage.ts reads UPLOAD_DIR at import time.
import("../src/lib/server/seed")
  .then((m) => m.runSeedCli())
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  });
