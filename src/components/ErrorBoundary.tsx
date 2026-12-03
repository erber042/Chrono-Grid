import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Ein unerwarteter Fehler ist aufgetreten.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('CHRONO // GRID ErrorBoundary:', error, info);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      let displayDetail = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed && typeof parsed.error === 'string') {
          displayDetail = `Datenbank-Fehler (${parsed.operationType || 'zugriff'}): ${parsed.error}`;
        }
      } catch {
        // Plain text error
      }

      return (
        <div className="min-h-screen bg-[#070913] text-slate-100 flex items-center justify-center p-4">
          <div className="glass-panel max-w-lg w-full rounded-2xl p-6 sm:p-7 border border-rose-500/40">
            <div className="flex items-center gap-3 text-rose-400 mb-3">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h1 className="font-['Orbitron'] text-lg font-bold text-white tracking-wider">
                Verbindungs- oder Anwendungsfehler
              </h1>
            </div>
            <p className="text-sm font-['Rajdhani'] text-slate-300 leading-relaxed mb-4">
              Beim Verarbeiten Ihrer Daten ist ein Fehler aufgetreten. Ihre bereits gespeicherten
              Wochenzeiten bleiben sicher erhalten.
            </p>
            <div className="bg-black/50 border border-white/10 rounded-xl p-3 text-xs font-mono text-rose-200 break-words mb-5">
              {displayDetail}
            </div>
            <button
              type="button"
              onClick={this.handleReload}
              className="w-full min-h-[44px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-['Orbitron'] text-xs font-bold tracking-wider bg-cyan-400 hover:bg-cyan-300 text-slate-950 transition-all cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Anwendung neu laden</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
