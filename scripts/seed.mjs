// Loads the sample catalogue into the database BACKEND points at: categories with pictures,
// products with variants, specifications and photos, and the brand collections with their logos
// (content/README.md). Safe to re-run: existing slugs are skipped and pictures are only added where
// there are none. Migrations never insert catalog data, so deploys start empty.
import { existsSync } from "node:fs";

import { getSeedBackend } from "./seed-backend.mjs";
import { CATEGORIES, seedCatalog } from "./seed-catalog.mjs";

// Variables already set in the shell win over .env.local (for seeding another environment).
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const backend = await getSeedBackend();
try {
  const { created, images, brands, tagged } = await seedCatalog(backend);
  console.warn(
    `Seed done (${backend.name}): ${CATEGORIES.length} categories checked, ${created} products created, ` +
      `${images} pictures added, ${brands} brands created, ${tagged ?? 0} products linked to brands.`,
  );
} finally {
  await backend.close();
}
