import esbuild from "../mpr/node_modules/esbuild/lib/main.js";
await esbuild.build({ entryPoints: ["dump.ts"], bundle: true, platform: "node", target: "node18", format: "esm", outfile: "dump.mjs", loader: { ".bin": "binary" }, nodePaths: ["../mpr/node_modules"], logLevel: "warning" });
