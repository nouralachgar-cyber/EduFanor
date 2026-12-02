import React from 'react';
import GlobeFallback from './GlobeFallback';

/**
 * Scoped error boundary for 3D globe renderers.
 *
 * WebGL can fail on low-end devices, in browsers with hardware acceleration
 * disabled, or when the browser refuses a new context. Catching the failure
 * here keeps the rest of the page (and the app-level ErrorBoundary) intact.
 */
class GlobeErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error('GlobeErrorBoundary caught a 3D rendering error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback ?? <GlobeFallback />;
    }
    return this.props.children;
  }
}

export default GlobeErrorBoundary;
