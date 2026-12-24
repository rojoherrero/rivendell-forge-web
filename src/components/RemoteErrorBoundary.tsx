import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

interface RemoteErrorBoundaryProps {
  remoteName: string;
  onRetry?: () => void;
  children: ReactNode;
}

interface RemoteErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class RemoteErrorBoundary extends Component<
  RemoteErrorBoundaryProps,
  RemoteErrorBoundaryState
> {
  state: RemoteErrorBoundaryState = {
    hasError: false,
    message: "",
  };

  static getDerivedStateFromError(error: unknown): RemoteErrorBoundaryState {
    const message =
      error instanceof Error && error.message
        ? error.message
        : "Failed to load microfrontend module";
    return { hasError: true, message };
  }

  componentDidCatch(_error: unknown, _info: ErrorInfo) {
    // Error UI state is handled by getDerivedStateFromError; keep console clean in tests.
  }

  private handleRetry = () => {
    this.setState({ hasError: false, message: "" });
    this.props.onRetry?.();
  };

  render() {
    if (this.state.hasError) {
      return (
        <section
          role="alert"
          className="rounded-2xl border border-crimson-500/40 bg-forge-obsidian/90 p-8 shadow-xl"
        >
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-crimson-500/40 bg-crimson-500/15 text-crimson-400">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold tracking-widest text-crimson-400 uppercase">
                Module Unavailable
              </p>
              <h2 className="mt-1 font-display text-2xl font-semibold text-mithril-50">
                {this.props.remoteName} is temporarily unavailable
              </h2>
              <p className="mt-2 text-sm text-mithril-300">
                The other halls of the Forge remain operational. You can retry
                loading this module or navigate elsewhere from the sidebar.
              </p>
              <p className="mt-3 rounded-lg border border-forge-border bg-forge-void/70 px-3 py-2 font-mono text-xs text-mithril-400">
                {this.state.message}
              </p>
              <button
                type="button"
                onClick={this.handleRetry}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-ember-500 to-ember-400 px-4 py-2 text-xs font-semibold text-forge-void shadow-lg shadow-ember-500/15 transition hover:brightness-110"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry Module
              </button>
            </div>
          </div>
        </section>
      );
    }

    return this.props.children;
  }
}

export function RemoteLoadingFallback({ remoteName }: { remoteName: string }) {
  return (
    <div
      role="status"
      aria-label={`Loading ${remoteName}`}
      className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border border-forge-border bg-forge-obsidian/60 p-8 text-mithril-300"
    >
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-ember-400/30 border-t-ember-400" />
      <p className="text-sm tracking-wide">Loading {remoteName}...</p>
    </div>
  );
}
