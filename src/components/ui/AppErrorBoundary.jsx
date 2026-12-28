import { Component } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

/**
 * Safety net preventing any transient render or IndexedDB upgrade error
 * from ever leaving the user staring at a blank dark screen.
 */
export class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'Unexpected display error.',
    };
  }

  handleRecover = () => {
    this.setState({ hasError: false, message: '' });
    if (typeof document !== 'undefined') {
      document.body.style.overflow = '';
    }
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
    }
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-dvh w-full items-center justify-center bg-[#0B0D12] p-6 text-slate-100">
        <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#13161F] p-6 text-center shadow-2xl">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/20 text-rose-400">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-extrabold text-white">
            Something blinked while switching views
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
            {this.state.message}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={this.handleRecover}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-brand px-4 text-xs font-bold text-white hover:bg-brand-hover"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Retry View</span>
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[42px] rounded-xl border border-white/15 bg-white/5 px-4 text-xs font-semibold text-slate-200 hover:bg-white/10"
            >
              Reload App
            </button>
          </div>
        </div>
      </div>
    );
  }
}
