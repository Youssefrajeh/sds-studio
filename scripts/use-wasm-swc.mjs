// Some Windows PCs (Smart App Control / App Control policies) block Next.js's
// native compiler. Next.js then falls back to the WebAssembly compiler, but
// only looks for it in node_modules/next/wasm. This copies it there.
import { cpSync, existsSync } from "node:fs";

const from = "node_modules/@next/swc-wasm-nodejs";
const to = "node_modules/next/wasm/@next/swc-wasm-nodejs";
if (existsSync(from)) {
  cpSync(from, to, { recursive: true });
  console.log("WebAssembly compiler ready for Next.js.");
}
