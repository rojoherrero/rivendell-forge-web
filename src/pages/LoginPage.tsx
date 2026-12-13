import { useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { Flame, Lock, Mail, AlertTriangle } from "lucide-react";
import { useAuth } from "../auth/AuthContext";

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname ?? "/smiths";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<{ message: string; requestId?: string } | null>(null);

  if (user) {
    return <Navigate to={from} replace />;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      const typed = err as Error & { requestId?: string };
      setError({
        message: typed.message || "Authentication failed",
        requestId: typed.requestId,
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl border border-forge-border bg-forge-obsidian/95 p-8 shadow-2xl shadow-black/50 backdrop-blur-md">
        <div className="mb-7 flex flex-col items-center text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-ember-500/40 bg-gradient-to-br from-ember-500/25 to-forge-slate text-ember-300 shadow-lg shadow-ember-500/15">
            <Flame className="h-7 w-7" />
          </div>
          <h1 className="font-display text-2xl font-semibold tracking-wider text-mithril-50">
            The Forge of Rivendell
          </h1>
          <p className="mt-1.5 text-sm text-mithril-300">
            Sign in with your Rivendell identity to enter the halls.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-xl border border-crimson-500/40 bg-crimson-500/10 px-4 py-3 text-sm text-crimson-400"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p>{error.message}</p>
              {error.requestId && (
                <p className="mt-1 font-mono text-[11px] text-mithril-500">
                  request_id: {error.requestId}
                </p>
              )}
            </div>
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="mb-1.5 block text-xs font-medium tracking-wide text-mithril-300 uppercase"
            >
              Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-mithril-500" />
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="elrond@rivendell.elf"
                className="w-full rounded-xl border border-forge-border bg-forge-void/80 py-2.5 pr-4 pl-10 text-sm text-mithril-50 placeholder:text-mithril-500 focus:border-ember-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="mb-1.5 block text-xs font-medium tracking-wide text-mithril-300 uppercase"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-mithril-500" />
              <input
                id="login-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full rounded-xl border border-forge-border bg-forge-void/80 py-2.5 pr-4 pl-10 text-sm text-mithril-50 placeholder:text-mithril-500 focus:border-ember-400 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 w-full rounded-xl bg-gradient-to-r from-ember-500 to-ember-400 px-4 py-2.5 text-sm font-semibold text-forge-void shadow-lg shadow-ember-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Entering the Forge..." : "Sign In"}
          </button>
        </form>

        <div className="mt-6 rounded-xl border border-forge-border/60 bg-forge-slate/40 px-4 py-3 text-xs text-mithril-300">
          <p className="font-medium text-mithril-100">Local Dev Seeded Steward</p>
          <p className="mt-1 font-mono text-[11px] text-mithril-300">
            elrond@rivendell.elf / mithril-steward-secret
          </p>
        </div>
      </div>
    </div>
  );
}
