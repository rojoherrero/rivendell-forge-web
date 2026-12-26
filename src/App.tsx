import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider, RequireAuth, RequireRole } from "./auth/AuthContext";
import { ImperativeRemoteRoute } from "./components/ImperativeRemoteRoute";
import { Layout } from "./components/Layout";
import { RemoteRoute } from "./components/RemoteRoute";
import { ToastProvider } from "./components/ToastContext";
import { LoginPage } from "./pages/LoginPage";
import { loadCommerceRemote } from "./remotes/commerce";

const loadSmithsPage = () =>
  import("mf_workforce/SmithsPage").then((m) => ({ default: m.SmithsPage }));
const loadWorkbenchPage = () =>
  import("mf_workforce/WorkbenchPage").then((m) => ({
    default: m.WorkbenchPage,
  }));
const loadIdentitiesPage = () =>
  import("mf_workforce/IdentitiesPage").then((m) => ({
    default: m.IdentitiesPage,
  }));
const loadMaterialsPage = () =>
  import("mf_inventory/MaterialsPage").then((m) => ({
    default: m.MaterialsPage,
  }));

export function createAppQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: 1,
        staleTime: 10_000,
        refetchOnWindowFocus: false,
      },
    },
  });
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }
      >
        <Route path="/" element={<Navigate to="/smiths" replace />} />
        <Route
          path="/smiths"
          element={
            <RemoteRoute
              key="smiths"
              remoteName="Forge Roster"
              load={loadSmithsPage}
            />
          }
        />
        <Route
          path="/materials"
          element={
            <RemoteRoute
              key="materials"
              remoteName="Materials Vault"
              load={loadMaterialsPage}
            />
          }
        />
        <Route
          path="/commissions"
          element={
            <ImperativeRemoteRoute
              key="commissions"
              remoteName="Commissions"
              load={loadCommerceRemote}
            />
          }
        />
        <Route
          path="/me"
          element={
            <RemoteRoute
              key="workbench"
              remoteName="My Workbench"
              load={loadWorkbenchPage}
            />
          }
        />
        <Route
          path="/admin/identities"
          element={
            <RequireRole roles={["steward"]}>
              <RemoteRoute
                key="identities"
                remoteName="Steward Console"
                load={loadIdentitiesPage}
              />
            </RequireRole>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/smiths" replace />} />
    </Routes>
  );
}

const defaultQueryClient = createAppQueryClient();

export default function App() {
  return (
    <QueryClientProvider client={defaultQueryClient}>
      <ToastProvider>
        <BrowserRouter>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </BrowserRouter>
      </ToastProvider>
    </QueryClientProvider>
  );
}
