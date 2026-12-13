import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('App ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let parsedMessage = this.state.errorMessage;
      try {
        const parsed = JSON.parse(this.state.errorMessage);
        if (parsed && parsed.error) {
          parsedMessage = `Database access notice (${parsed.operationType} on ${parsed.path}): ${parsed.error}`;
        }
      } catch {
        // Non-JSON error string
      }

      return (
        <div className="min-h-screen bg-[#F7F7F5] text-[#111614] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-stone-200 rounded-xl p-8">
            <p className="text-xs font-medium text-stone-500 mb-2">System Recovery</p>
            <h1 className="text-2xl font-semibold tracking-tight mb-3">
              Unable to complete that operation
            </h1>
            <p className="text-sm text-stone-600 leading-relaxed mb-6">{parsedMessage}</p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, errorMessage: '' })}
              className="px-4 py-2 bg-[#136F48] text-white text-sm font-medium rounded-lg hover:bg-[#0E5A3A] transition-colors cursor-pointer"
            >
              Return to Lounge
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
