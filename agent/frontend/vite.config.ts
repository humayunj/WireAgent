import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

/**
 * Privy bundles optional Solana peers; Vite's `__vite-optional-peer-dep` stubs omit exports and fail the build.
 * Do not alias `@solana/kit` globally — `x402` (imported by Privy) needs the real package from its node_modules.
 * Only resolve shims when the importer is from `@privy-io/react-auth`.
 * @see https://docs.privy.io/basics/troubleshooting/react-frameworks
 */
function privySolanaOptionalPeerShims(): Plugin {
  const shim = (file: string) => fileURLToPath(new URL(file, import.meta.url));

  const isPrivyImporter = (importer: string | undefined) =>
    !!importer?.includes("node_modules/@privy-io/react-auth/");

  return {
    name: "privy-solana-optional-peer-shims",
    enforce: "pre",
    resolveId(id, importer) {
      if (!isPrivyImporter(importer)) return null;
      switch (id) {
        case "@solana/kit":
          return shim("./src/shims/solana-kit.ts");
        case "@solana-program/memo":
          return shim("./src/shims/solana-program-memo.ts");
        case "@solana-program/system":
          return shim("./src/shims/solana-program-system.ts");
        case "@solana-program/token":
          return shim("./src/shims/solana-program-token.ts");
        default:
          return null;
      }
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [privySolanaOptionalPeerShims(), react(), tailwindcss()],
});
