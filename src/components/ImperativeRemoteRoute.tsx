import { useCallback, useState } from "react";
import type { ForgeImperativeRemote } from "../shell/bridge";
import { ImperativeRemoteMount } from "./ImperativeRemoteMount";
import { RemoteErrorBoundary } from "./RemoteErrorBoundary";

export interface ImperativeRemoteRouteProps {
  remoteName: string;
  load: (attempt: number) => Promise<ForgeImperativeRemote>;
}

/**
 * Combines `<RemoteErrorBoundary>` and `<ImperativeRemoteMount>` with retry
 * attempt tracking so recovering from a stopped WASM/imperative remote cleanly
 * bypasses browser ESM module rejection caching.
 */
export function ImperativeRemoteRoute({
  remoteName,
  load,
}: ImperativeRemoteRouteProps) {
  const [attempt, setAttempt] = useState(0);
  const loadForAttempt = useCallback(() => load(attempt), [load, attempt]);

  return (
    <RemoteErrorBoundary
      remoteName={remoteName}
      onRetry={() => setAttempt((n) => n + 1)}
    >
      <ImperativeRemoteMount
        key={attempt}
        remoteName={remoteName}
        load={loadForAttempt}
      />
    </RemoteErrorBoundary>
  );
}
