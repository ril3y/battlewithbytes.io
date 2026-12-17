#!/usr/bin/env node
/**
 * Copies the two Rust/WASM binaries into public/wasm so the static export
 * serves them at <basePath>/wasm/. The JavaScript glue is bundled by webpack;
 * only the .wasm files are fetched at run time, and nothing else puts them
 * where the browser can reach them. Runs before `dev` and `build`.
 */
const fs = require("fs");
const path = require("path");

const packages = path.join(__dirname, "..", "..", "..", "packages");
const dest = path.join(__dirname, "..", "public", "wasm");

const files = [
  ["battlemagic-analyzer", "battlemagic_analyzer_bg.wasm"],
  ["battlemagic-core", "battlemagic_core_bg.wasm"],
];

fs.mkdirSync(dest, { recursive: true });
for (const [pkg, file] of files) {
  const from = path.join(packages, pkg, "pkg", file);
  if (!fs.existsSync(from)) {
    console.error(
      `copy-wasm: ${from} is missing. Build it first: pnpm turbo run build:wasm`,
    );
    process.exit(1);
  }
  fs.copyFileSync(from, path.join(dest, file));
  console.log(`copy-wasm: ${file}`);
}
