import { lazy, Suspense, useMemo, useState, type ComponentType } from "react";
import {
  RemoteErrorBoundary,
  RemoteLoadingFallback,
} from "./RemoteErrorBoundary";

export interface RemoteRouteProps {
  remoteName: string;
  load: () => Promise<{ default: ComponentType }>;
}

export function RemoteRoute({ remoteName, load }: RemoteRouteProps) {
  const [attempt, setAttempt] = useState(0);

  const LazyComponent = useMemo(() => {
    void attempt;
    return lazy(load);
  }, [load, attempt]);

  return (
    <RemoteErrorBoundary
      remoteName={remoteName}
      onRetry={() => setAttempt((n) => n + 1)}
    >
      <Suspense fallback={<RemoteLoadingFallback remoteName={remoteName} />}>
        <LazyComponent />
      </Suspense>
    </RemoteErrorBoundary>
  );
}
