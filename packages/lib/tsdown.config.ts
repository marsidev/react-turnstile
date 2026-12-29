import { defineConfig } from "tsdown";

const shared = {
  outDir: "dist",
  format: ["esm"] as ["esm"],
  dts: true,
  minify: true,
  treeshake: true,
  outExtensions: () => ({
    js: ".js",
    dts: ".d.ts"
  })
};

export default defineConfig([
  {
    ...shared,
    entry: ["src/index.ts"],
    clean: true,
    banner: {
      js: "'use client';"
    }
  },
  {
    ...shared,
    entry: ["src/server.ts"],
    clean: false
  }
]);
