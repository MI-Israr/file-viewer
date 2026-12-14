import React, { Component, ErrorInfo, ReactNode } from "react";
import { reportViewerFailure, ViewerKey } from "@/utils/viewerTelemetry";
import { VIEWER_RENDER_FAILED } from "@/utils/viewerErrorCodes";

interface Props {
  children: ReactNode;
  viewer: ViewerKey;
  route: string;
  onReset?: () => void;
}

interface State {
  hasError: boolean;
}

export class ViewerErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
  };

  public static getDerivedStateFromError(_: Error): State {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    reportViewerFailure({
      error,
      safeMessage: "An unexpected error occurred while rendering the viewer.",
      context: {
        viewer: this.props.viewer,
        route: this.props.route,
        phase: "rendering",
        category: "render-error",
        errorCode: VIEWER_RENDER_FAILED,
        expected: false,
      },
      level: "error",
    });
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-surface text-on-surface rounded-xl border border-outline-variant">
          <svg className="w-16 h-16 text-error mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <h2 className="text-xl font-bold mb-2">Viewer Encountered an Error</h2>
          <p className="text-on-surface-variant mb-6 max-w-md">
            We're sorry, but the file viewer encountered an unexpected error and cannot continue rendering.
          </p>
          <div className="flex gap-4">
            <button
              onClick={() => {
                this.setState({ hasError: false });
                if (this.props.onReset) this.props.onReset();
              }}
              className="px-6 py-2 bg-primary text-on-primary font-medium rounded-full hover:bg-primary/90 transition-colors"
            >
              Try Again
            </button>
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-2 border border-outline text-primary font-medium rounded-full hover:bg-surface-variant transition-colors"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
