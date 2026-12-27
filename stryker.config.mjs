/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
export default {
  packageManager: "npm",
  testRunner: "vitest",
  vitest: {
    configFile: "vite.config.ts",
    related: true,
  },
  coverageAnalysis: "perTest",
  concurrency: 4,
  timeoutMS: 15000,
  timeoutFactor: 2,
  plugins: [
    "@stryker-mutator/vitest-runner",
    "./src/contracts/stryker-jsx-ignorer.mjs",
  ],
  ignorers: ["jsx-ui-attributes"],
  mutate: [
    "src/api/client.ts",
    "src/api/bff.ts",
    "src/auth/AuthContext.tsx",
    "src/components/RemoteRoute.tsx",
    "src/components/RemoteErrorBoundary.tsx",
    "src/components/ImperativeRemoteMount.tsx",
    "src/components/ServiceHealthPill.tsx",
    "src/components/ModalShell.tsx",
    "src/components/ToastContext.tsx",
    "src/App.tsx",
  ],
  reporters: ["html", "json", "clear-text", "progress"],
  jsonReporter: {
    fileName: "reports/mutation/mutation.json",
  },
  htmlReporter: {
    fileName: "reports/mutation/index.html",
  },
  thresholds: {
    high: 90,
    low: 85,
    break: 85,
  },
};
