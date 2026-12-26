import { useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  Eye,
  EyeOff,
  Flame,
  Gem,
  Hammer,
  Lock,
  Mail,
  ScrollText,
  Shield,
} from "lucide-react";
import { useAuth } from "../auth/AuthContext";

const DEV_STEWARD_EMAIL = "elrond@rivendell.elf";
const DEV_STEWARD_PASSWORD = "mithril-steward-secret";

const FORGE_PILLARS = [
  { label: "Forge Roster", icon: Hammer },
  { label: "Materials Vault", icon: Gem },
  { label: "Commissions", icon: ScrollText },
  { label: "Steward Governance", icon: Shield },
] as const;

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from =
    (location.state as { from?: { pathname: string } } | null)?.from
      ?.pathname ?? "/smiths";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<{
    message: string;
    requestId?: string;
  } | null>(null);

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

  function fillDevSteward() {
    setEmail(DEV_STEWARD_EMAIL);
    setPassword(DEV_STEWARD_PASSWORD);
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-forge-void p-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 65% 55% at 15% 15%, rgba(240, 180, 67, 0.12), transparent 65%), radial-gradient(ellipse 55% 50% at 85% 85%, rgba(127, 146, 172, 0.14), transparent 65%)",
        }}
      />

      <div className="relative grid w-full max-w-4xl items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
        <section className="space-y-6 text-center lg:text-left">
          <div className="inline-flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-ember-500/40 bg-gradient-to-br from-ember-500/25 to-forge-slate text-ember-300 shadow-lg shadow-ember-500/15">
              <Flame className="h-6 w-6" />
            </div>
            <div className="text-left">
              <span className="inline-flex items-center rounded-full border border-ember-500/35 bg-ember-500/10 px-2.5 py-0.5 text-[10px] font-semibold tracking-widest text-ember-300 uppercase">
                Staff Console
              </span>
              <p className="mt-1 text-xs tracking-wide text-mithril-400">
                House of Elrond · Imladris
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <h1 className="font-display text-3xl font-semibold tracking-wider text-mithril-50 sm:text-4xl">
              The Forge of Rivendell
            </h1>
            <p className="mx-auto max-w-md text-sm leading-relaxed text-mithril-300 lg:mx-0">
              Coordinate master smiths, steward precious alloys, and oversee
              bespoke commissions across the halls of Rivendell.
            </p>
          </div>

          <ul className="flex flex-wrap justify-center gap-2 lg:justify-start">
            {FORGE_PILLARS.map(({ label, icon: Icon }) => (
              <li
                key={label}
                className="inline-flex items-center gap-1.5 rounded-full border border-forge-border/80 bg-forge-obsidian/80 px-3 py-1.5 text-xs text-mithril-300"
              >
                <Icon className="h-3.5 w-3.5 text-ember-400" aria-hidden="true" />
                {label}
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-forge-border bg-forge-obsidian/95 p-8 shadow-2xl shadow-black/50 backdrop-blur-md">
          <div className="mb-6">
            <h2 className="font-display text-xl font-semibold tracking-wide text-mithril-50">
              Enter the Halls
            </h2>
            <p className="mt-1 text-xs text-mithril-400">
              Sign in with your Rivendell identity credentials.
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
                  <p className="mt-1 font-mono text-[11px] text-mithril-400">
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
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-mithril-400" />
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
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-mithril-400" />
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-xl border border-forge-border bg-forge-void/80 py-2.5 pr-11 pl-10 text-sm text-mithril-50 placeholder:text-mithril-500 focus:border-ember-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1.5 text-mithril-400 transition hover:text-mithril-100"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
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

          <details className="mt-6 rounded-xl border border-forge-border/60 bg-forge-slate/35 px-4 py-3 text-xs text-mithril-300">
            <summary className="cursor-pointer font-medium text-mithril-300 select-none hover:text-mithril-100">
              Local Development Access
            </summary>
            <div className="mt-3 space-y-2.5 border-t border-forge-border/50 pt-3">
              <p className="font-mono text-[11px] text-mithril-300">
                {DEV_STEWARD_EMAIL} / {DEV_STEWARD_PASSWORD}
              </p>
              <button
                type="button"
                onClick={fillDevSteward}
                className="w-full rounded-lg border border-forge-border bg-forge-void/70 px-3 py-1.5 text-xs font-medium text-ember-300 transition hover:border-ember-500/50 hover:bg-forge-slate"
              >
                Fill Dev Steward
              </button>
            </div>
          </details>
        </section>
      </div>
    </div>
  );
}
