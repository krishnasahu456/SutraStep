import { Component, type ErrorInfo, type ReactNode } from 'react';
import { UI_COPY } from '../data/conceptCard';
import type { Language } from '../types/tutor';

interface ErrorBoundaryProps {
  language: Language;
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('SutraStep panel error:', error, info.componentStack);
  }

  private handleReset = (): void => {
    this.setState({ hasError: false });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      const copy = UI_COPY[this.props.language];
      return (
        <div
          role="alert"
          className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-[var(--text-primary)]"
        >
          <h2 className="font-editorial text-lg font-bold">{copy.errorFallbackTitle}</h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">{copy.errorFallbackBody}</p>
          <button
            type="button"
            onClick={this.handleReset}
            className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-md bg-[var(--accent-btn)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
          >
            {copy.errorFallbackRetry}
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
