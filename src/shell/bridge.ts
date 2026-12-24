import type { Identity, Role } from "../api/client";
import type { ToastTone } from "../components/ToastContext";

export const FORGE_SHELL_BRIDGE_VERSION = 1 as const;
export { authorizedFetch, getApiOrigin } from "../api/client";

export interface ForgeAuthSnapshot {
  user: Identity | null;
  isLoading: boolean;
  isSteward: boolean;
  isWorker: boolean;
  canManageProfiles: boolean;
  hasRole: (role: Role) => boolean;
}

export interface ForgeShellBridge {
  getApiOrigin: () => string;
  authorizedFetch: (
    input: RequestInfo | URL,
    init?: RequestInit,
  ) => Promise<Response>;
  getAuth: () => ForgeAuthSnapshot;
  subscribeAuth: (
    listener: (snapshot: ForgeAuthSnapshot) => void,
  ) => () => void;
  pushToast: (tone: ToastTone, title: string, description?: string) => void;
  navigate: (to: string, options?: { replace?: boolean }) => void;
  invalidateQueries: (queryKey: readonly unknown[]) => Promise<void>;
}

export type UnmountFn = () => void;

export interface ForgeImperativeRemote {
  mount: (
    container: HTMLElement,
    bridge: ForgeShellBridge,
  ) => UnmountFn | Promise<UnmountFn>;
}
