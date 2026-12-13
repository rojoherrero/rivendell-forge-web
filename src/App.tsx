import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider, RequireAuth, RequireRole } from "./auth/AuthContext";
import { Layout } from "./components/Layout";
import { ToastProvider } from "./components/ToastContext";
import { IdentitiesPage } from "./pages/IdentitiesPage";
import { LoginPage } from "./pages/LoginPage";
import { MaterialsPage } from "./pages/MaterialsPage";
import { SmithsPage } from "./pages/SmithsPage";
import { WorkbenchPage } from "./pages/WorkbenchPage";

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
        <Route path="/smiths" element={<SmithsPage />} />
        <Route path="/materials" element={<MaterialsPage />} />
        <Route path="/me" element={<WorkbenchPage />} />
        <Route
          path="/admin/identities"
          element={
            <RequireRole roles={["steward"]}>
              <IdentitiesPage />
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
