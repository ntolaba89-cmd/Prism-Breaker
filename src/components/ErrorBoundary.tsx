import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled application error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-screen w-screen flex-col items-center justify-center bg-[#060A14] p-6 text-center text-slate-100">
          <h1 className="font-display text-3xl font-bold text-[#22D3EE]">
            Prism Breaker
          </h1>
          <p className="mt-2 max-w-sm text-sm text-slate-300">
            Ocurrió un problema inesperado. Tu progreso local sigue guardado en este dispositivo.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 min-h-[42px] rounded-lg bg-[#22D3EE] px-5 py-2 text-sm font-bold text-[#060A14] transition-colors hover:bg-[#67e8f9] cursor-pointer"
          >
            Recargar juego
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
