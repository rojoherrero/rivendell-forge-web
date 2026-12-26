import {
  lazy,
  Suspense,
  useState,
  type ComponentType,
  type LazyExoticComponent,
} from "react";
import {
  RemoteErrorBoundary,
  RemoteLoadingFallback,
} from "./RemoteErrorBoundary";

export type RemoteLoader = () => Promise<{ default: ComponentType }>;

export interface RemoteRouteProps {
  remoteName: string;
  load: RemoteLoader;
}

/**
 * Cache `React.lazy` wrappers per `(load, attempt)` outside React render state.
 * Calling `lazy(load)` inside `useMemo` breaks React 19 concurrent transitions
 * (used by React Router v7 `<NavLink>`): an uncommitted suspended render drops
 * the memoized value, recreating an uninitialized `lazy()` on every retry and
 * looping indefinitely.
 */
const lazyComponentCache = new WeakMap<
  RemoteLoader,
  Map<number, LazyExoticComponent<ComponentType>>
>();

function getLazyComponent(
  load: RemoteLoader,
  attempt: number,
): LazyExoticComponent<ComponentType> {
  let byAttempt = lazyComponentCache.get(load);
  if (!byAttempt) {
    byAttempt = new Map();
    lazyComponentCache.set(load, byAttempt);
  }
  let cached = byAttempt.get(attempt);
  if (!cached) {
    cached = lazy(load);
    byAttempt.set(attempt, cached);
  }
  return cached;
}

export function RemoteRoute({ remoteName, load }: RemoteRouteProps) {
  const [attempt, setAttempt] = useState(0);
  const LazyComponent = getLazyComponent(load, attempt);

  return (
    <RemoteErrorBoundary
      key={remoteName}
      remoteName={remoteName}
      onRetry={() => setAttempt((n) => n + 1)}
    >
      <Suspense fallback={<RemoteLoadingFallback remoteName={remoteName} />}>
        <LazyComponent />
      </Suspense>
    </RemoteErrorBoundary>
  );
}
