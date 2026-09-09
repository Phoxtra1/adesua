import React, { Component, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ShieldAlert, RefreshCw, Home } from "lucide-react";
import logo from "@/assets/adesua-logo.png";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("Uncaught error caught by ErrorBoundary:", error, errorInfo);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleGoHome = () => {
    window.location.href = "/";
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF6F0] flex flex-col items-center justify-center p-6 text-slate-900 font-sans">
          <div className="mb-6">
            <div className="flex items-center gap-2.5">
              <img src={logo} alt="Adesua logo" width={48} height={48} className="rounded-full object-cover" />
              <span className="display text-xl font-semibold leading-none">Adesua</span>
            </div>
          </div>

          <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200 p-8 shadow-xl text-center space-y-6">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-[#E87A24] flex items-center justify-center font-bold">
              <ShieldAlert className="h-7 w-7" />
            </div>

            <div className="space-y-2">
              <h1 className="text-xl font-bold font-serif text-slate-900">
                Temporary Rendering Connection Issue
              </h1>
              <p className="text-xs text-slate-600 leading-relaxed">
                Adesua encountered a network synchronization or display delay. Your account progress and data remain safe.
              </p>
            </div>

            {this.state.error?.message && (
              <details className="text-left bg-slate-50 border border-slate-200 rounded-xl p-3 text-[11px] font-mono text-slate-700 space-y-1">
                <summary className="cursor-pointer font-bold text-slate-800 hover:text-[#E87A24]">
                  Technical Error Diagnostics
                </summary>
                <div className="mt-2 text-rose-600 break-words font-sans text-xs">
                  {this.state.error.message}
                </div>
              </details>
            )}

            <div className="flex flex-col gap-2.5 pt-2">
              <Button
                onClick={this.handleReload}
                className="w-full bg-[#E87A24] hover:bg-[#0F172A] text-white font-bold h-11 text-xs shadow-sm gap-2"
              >
                <RefreshCw className="h-4 w-4" /> Reload Page
              </Button>
              <Button
                variant="outline"
                onClick={this.handleGoHome}
                className="w-full border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold h-10 text-xs gap-2"
              >
                <Home className="h-4 w-4 text-slate-500" /> Go to Homepage
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
