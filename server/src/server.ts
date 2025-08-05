import "dotenv/config";

import "@/scheduler";
import { app } from "@/app";
import { CONFIG } from "@/config";
import { connectToDB } from "@/db";

connectToDB()
  .then(() => {
    console.log("✅ Connected to MongoDB");
  })
  .catch((error) => {
    console.error("❌ Failed to connect to MongoDB:", error.message);
    process.exit(1);
  });

const PORT = CONFIG.PORT || 8000;
app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
