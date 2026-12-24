import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { authorizedFetch, getApiOrigin } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { useToast } from "./ToastContext";
import { RemoteLoadingFallback } from "./RemoteErrorBoundary";
import type {
  ForgeAuthSnapshot,
  ForgeImperativeRemote,
  ForgeShellBridge,
  UnmountFn,
} from "../shell/bridge";

export interface ImperativeRemoteMountProps {
  remoteName: string;
  load: () => Promise<ForgeImperativeRemote>;
}

/**
 * Mounts any framework-agnostic or WebAssembly (Rust/Leptos/Yew, Go/WASM)
 * remote adhering to `mount(container, bridge) => unmount`, forwarding async
 * load or mount failures to the enclosing `<RemoteErrorBoundary>`.
 */
export function ImperativeRemoteMount({
  remoteName,
  load,
}: ImperativeRemoteMountProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const auth = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const authSnapshotRef = useRef<ForgeAuthSnapshot>({
    user: auth.user,
    isLoading: auth.isLoading,
    isSteward: auth.isSteward,
    isWorker: auth.isWorker,
    canManageProfiles: auth.canManageProfiles,
    hasRole: auth.hasRole,
  });
  const listenersRef = useRef(
    new Set<(snapshot: ForgeAuthSnapshot) => void>(),
  );
  const callbacksRef = useRef({ pushToast, navigate, queryClient });
  callbacksRef.current = { pushToast, navigate, queryClient };

  const [mounted, setMounted] = useState(false);
  const [asyncError, setAsyncError] = useState<Error | null>(null);

  useEffect(() => {
    const snapshot: ForgeAuthSnapshot = {
      user: auth.user,
      isLoading: auth.isLoading,
      isSteward: auth.isSteward,
      isWorker: auth.isWorker,
      canManageProfiles: auth.canManageProfiles,
      hasRole: auth.hasRole,
    };
    authSnapshotRef.current = snapshot;
    for (const listener of listenersRef.current) {
      listener(snapshot);
    }
  }, [
    auth.user,
    auth.isLoading,
    auth.isSteward,
    auth.isWorker,
    auth.canManageProfiles,
    auth.hasRole,
  ]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let unmount: UnmountFn | undefined;

    const bridge: ForgeShellBridge = {
      getApiOrigin,
      authorizedFetch,
      getAuth: () => authSnapshotRef.current,
      subscribeAuth: (listener) => {
        listenersRef.current.add(listener);
        return () => {
          listenersRef.current.delete(listener);
        };
      },
      pushToast: (tone, title, description) => {
        callbacksRef.current.pushToast(tone, title, description);
      },
      navigate: (to, options) => {
        callbacksRef.current.navigate(to, options);
      },
      invalidateQueries: (queryKey) =>
        callbacksRef.current.queryClient.invalidateQueries({ queryKey }),
    };

    async function boot() {
      try {
        const mod = await load();
        if (cancelled) return;
        const cleanup = await mod.mount(container!, bridge);
        if (cancelled) {
          cleanup();
          return;
        }
        unmount = cleanup;
        setMounted(true);
      } catch (err) {
        if (!cancelled) {
          setAsyncError(
            err instanceof Error ? err : new Error(String(err)),
          );
        }
      }
    }

    void boot();

    return () => {
      cancelled = true;
      unmount?.();
    };
  }, [load]);

  if (asyncError) {
    throw asyncError;
  }

  return (
    <div className="relative">
      {!mounted && <RemoteLoadingFallback remoteName={remoteName} />}
      <div
        ref={containerRef}
        data-forge-remote={remoteName}
        className={mounted ? undefined : "hidden"}
      />
    </div>
  );
}
