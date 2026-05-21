import React from 'react';

class TourErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    // Update state so the next render will show the fallback UI
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    // Log the error for debugging
    console.error('Dashboard tour error boundary caught an error:', error, errorInfo);
    
    // You could send this to an error reporting service
    // errorReportingService.captureException(error, { extra: errorInfo });
  }

  render() {
    if (this.state.hasError) {
      // Fallback UI - silently fail so dashboard still works
      console.warn('Dashboard tour failed to load, continuing without onboarding');
      return null; // Don't show anything, just let dashboard work normally
    }

    return this.props.children;
  }
}

export default TourErrorBoundary;