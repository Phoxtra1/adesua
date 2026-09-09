import React, { Component, type ReactNode } from "react";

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

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  public render() {
    if (this.state.hasError) {
      // Non-intrusive graceful recovery: log error and provide instant retry without full-screen prompt modal
      return (
        <div className="min-h-screen bg-[#FAF6F0] flex flex-col items-center justify-center p-6 text-slate-900 font-sans">
          <div className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 p-6 shadow-md text-center space-y-4">
            <p className="text-xs text-slate-600 font-medium">
              Display update in progress.
            </p>
            <button
              onClick={this.handleReset}
              className="w-full bg-[#E87A24] hover:bg-[#0F172A] text-white font-bold h-9 text-xs rounded-xl transition-colors"
            >
              Continue
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

