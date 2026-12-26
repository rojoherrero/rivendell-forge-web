import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { federation } from "@module-federation/vite";
import { mfeCssLayersPlugin } from "./src/contracts/mfe-css-layers";

export default defineConfig(({ mode }) => {
  const isTest = mode === "test";
  const remoteStubPath = new URL("./src/test/remoteStubs.tsx", import.meta.url)
    .pathname;

  return {
    base: "/",
    plugins: [
      react(),
      tailwindcss(),
      mfeCssLayersPlugin(),
      ...(!isTest
        ? [
            federation({
              name: "forge_shell",
              filename: "remoteEntry.js",
              dts: false,
              manifest: false,
              exposes: {
                "./auth": "./src/shell/auth.ts",
                "./toast": "./src/shell/toast.ts",
                "./api": "./src/shell/api.ts",
                "./ui": "./src/shell/ui.ts",
                "./bridge": "./src/shell/bridge.ts",
              },
              remotes: {
                mf_inventory: {
                  type: "module",
                  name: "mf_inventory",
                  entry: "/mf/inventory/remoteEntry.js",
                },
                mf_workforce: {
                  type: "module",
                  name: "mf_workforce",
                  entry: "/mf/workforce/remoteEntry.js",
                },
              },
              shared: {
                react: { singleton: true },
                "react-dom": { singleton: true },
                "react-router-dom": { singleton: true },
                "@tanstack/react-query": { singleton: true },
              },
            }),
          ]
        : []),
    ],
    resolve: isTest
      ? {
          alias: {
            "mf_inventory/MaterialsPage": remoteStubPath,
            "mf_workforce/SmithsPage": remoteStubPath,
            "mf_workforce/WorkbenchPage": remoteStubPath,
            "mf_workforce/IdentitiesPage": remoteStubPath,
          },
        }
      : undefined,
    build: {
      target: "esnext",
    },
    server: {
      proxy: {
        "/bff": {
          target: "http://localhost:8080",
          changeOrigin: true,
        },
        "/v1": {
          target: "http://localhost:8080",
          changeOrigin: true,
        },
        "/health": {
          target: "http://localhost:8080",
          changeOrigin: true,
        },
        "/mf": {
          target: "http://localhost:8080",
          changeOrigin: true,
        },
      },
    },
    test: {
      environment: "jsdom",
      globals: true,
      setupFiles: "./src/test/setup.ts",
      css: false,
      coverage: {
        provider: "v8",
        reporter: ["text", "html", "lcov"],
        reportsDirectory: "./coverage",
        include: ["src/**/*.{ts,tsx}"],
        exclude: [
          "src/api/gen/**",
          "src/contracts/**",
          "src/remotes/**",
          "src/shell/**",
          "src/main.tsx",
          "**/*.d.ts",
          "src/test/**",
          "**/*.test.{ts,tsx}",
        ],
      },
    },
  };
});
