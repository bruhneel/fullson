import { Component } from 'react';
import { Button } from './ui/index.js';
import { reportError } from '../utils/reportError.js';

// Catches a crash in the page below it so the surrounding layout (nav, tabs) keeps working.
// Layouts key it by pathname, so navigating away clears the error.
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error(error, info.componentStack);
    reportError(error);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div role="alert" className="mx-auto mt-10 max-w-md rounded-card border border-ink/[0.06] bg-card p-6 text-center shadow-card">
        <p className="font-display text-headline-sm text-ink">Something went wrong</p>
        <p className="mt-1 text-body-sm text-muted">This page hit an error. The rest of the app still works.</p>
        <Button className="mt-4" onClick={() => window.location.reload()}>Reload</Button>
      </div>
    );
  }
}
