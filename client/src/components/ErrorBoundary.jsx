/**
 * Global React Error Boundary
 * Catches unexpected rendering errors and displays a recovery screen instead of a blank page.
 */
import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error) {
    if (import.meta.env.DEV) {
      console.error('[ErrorBoundary]', error);
    }
  }

  handleReload = () => {
    this.setState({ hasError: false, errorMessage: '' });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-jira-bg flex items-center justify-center p-4">
          <div
            role="alert"
            className="w-full max-w-md bg-white rounded-2xl border border-rose-200 shadow-sm p-6 sm:p-8 text-center space-y-4"
          >
            <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle size={24} aria-hidden="true" />
            </div>
            <h1 className="text-lg font-bold text-jira-navy">Something went wrong</h1>
            <p className="text-xs text-jira-subtle leading-relaxed break-words">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-jira-blue hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm transition"
            >
              <RefreshCw size={14} aria-hidden="true" />
              <span>Reload Page</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
