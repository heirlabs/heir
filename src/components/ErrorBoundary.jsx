import React from 'react';
import { AlertTriangle, RefreshCw, Home, Bug } from 'lucide-react';
import { API } from '../config';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { 
      hasError: false, 
      error: null, 
      errorInfo: null,
      errorId: null
    };
  }

  static getDerivedStateFromError(_error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    // Generate unique error ID for tracking
    const errorId = `error_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    this.setState({
      error: error,
      errorInfo: errorInfo,
      errorId: errorId
    });

    // Always log error to console for debugging, even in production
    console.error('ErrorBoundary caught an error:', error, errorInfo);
    console.error('Error message:', error?.message);
    console.error('Error stack:', error?.stack);

    // Report error to monitoring service in production
    this.reportError(error, errorInfo, errorId);
  }

  reportError = async (error, errorInfo, errorId) => {
    try {
      // Send error report to backend
      await fetch(`${API.URL}/api/errors`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          errorId,
          message: error.message,
          stack: error.stack,
          componentStack: errorInfo.componentStack,
          timestamp: new Date().toISOString(),
          url: window.location.href,
          userAgent: navigator.userAgent,
          props: this.props.context || {}
        })
      });
    } catch (reportError) {
      console.error('Failed to report error:', reportError);
    }
  };

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.href = '/';
  };

  handleRetry = () => {
    this.setState({ 
      hasError: false, 
      error: null, 
      errorInfo: null,
      errorId: null 
    });
  };

  render() {
    // DEBUGGING: Add bypass option via URL param ?noerrorpage=1
    const urlParams = new URLSearchParams(window.location.search);
    const bypassErrorPage = urlParams.get('noerrorpage') === '1';
    
    if (this.state.hasError && bypassErrorPage) {
      // Bypass error page - show raw error in a simple div
      return (
        <div style={{ padding: '20px', fontFamily: 'monospace', background: '#ffeeee' }}>
          <h1 style={{ color: 'red' }}>RAW ERROR (noerrorpage=1 enabled)</h1>
          <h2>Error: {this.state.error?.toString()}</h2>
          <h3>Stack:</h3>
          <pre style={{ whiteSpace: 'pre-wrap', background: 'var(--color-bg-secondary)', padding: '10px' }}>
            {this.state.error?.stack}
          </pre>
          <h3>Component Stack:</h3>
          <pre style={{ whiteSpace: 'pre-wrap', background: 'var(--color-bg-secondary)', padding: '10px' }}>
            {this.state.errorInfo?.componentStack}
          </pre>
        </div>
      );
    }

    if (this.state.hasError) {
      // Render custom fallback UI
      const { fallback: CustomFallback } = this.props;
      
      if (CustomFallback) {
        return <CustomFallback 
          error={this.state.error}
          errorInfo={this.state.errorInfo}
          onRetry={this.handleRetry}
        />;
      }

      return (
        <div style={styles.container}>
          <div style={styles.errorCard}>
            <div style={styles.iconContainer}>
              <AlertTriangle size={48} style={styles.errorIcon} />
            </div>
            
            <h2 style={styles.title}>Oops! Something went wrong</h2>
            
            <p style={styles.message}>
              We encountered an unexpected error. Don't worry, this has been reported to our team.
            </p>

            {this.state.errorId && (
              <div style={styles.errorId}>
                <Bug size={16} />
                <span>Error ID: {this.state.errorId}</span>
              </div>
            )}

            <div style={styles.buttonContainer}>
              <button 
                onClick={this.handleRetry}
                style={styles.primaryButton}
              >
                <RefreshCw size={16} />
                Try Again
              </button>
              
              <button 
                onClick={this.handleReload}
                style={styles.secondaryButton}
              >
                <RefreshCw size={16} />
                Reload Page
              </button>
              
              <button 
                onClick={this.handleGoHome}
                style={styles.secondaryButton}
              >
                <Home size={16} />
                Go Home
              </button>
            </div>

            {/* Show error details in non-production or with debug mode */}
            {this.state.error && (
              <details style={styles.details}>
                <summary style={styles.detailsSummary}>Error Details (Debug Mode)</summary>
                <div style={styles.errorDetails}>
                  <h4>Error:</h4>
                  <pre style={styles.errorText}>{this.state.error.toString()}</pre>
                  
                  <h4>Stack Trace:</h4>
                  <pre style={styles.errorText}>{this.state.error.stack}</pre>
                  
                  {this.state.errorInfo && (
                    <>
                      <h4>Component Stack:</h4>
                      <pre style={styles.errorText}>{this.state.errorInfo.componentStack}</pre>
                    </>
                  )}
                </div>
              </details>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const styles = {
  container: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    padding: '20px',
    backgroundColor: '#f8f9fa',
    fontFamily: 'Inter, sans-serif'
  },
  errorCard: {
    backgroundColor: 'var(--color-bg-secondary)',
    borderRadius: '12px',
    padding: '40px',
    maxWidth: '500px',
    width: '100%',
    textAlign: 'center',
    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.1)',
    border: '1px solid #e9ecef'
  },
  iconContainer: {
    marginBottom: '20px'
  },
  errorIcon: {
    color: '#dc3545'
  },
  title: {
    fontSize: '24px',
    fontWeight: '600',
    color: '#212529',
    marginBottom: '12px'
  },
  message: {
    fontSize: '16px',
    color: '#6c757d',
    lineHeight: '1.5',
    marginBottom: '24px'
  },
  errorId: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    fontSize: '12px',
    color: '#6c757d',
    backgroundColor: '#f8f9fa',
    padding: '8px 12px',
    borderRadius: '6px',
    marginBottom: '24px',
    fontFamily: 'monospace'
  },
  buttonContainer: {
    display: 'flex',
    gap: '12px',
    flexDirection: 'column'
  },
  primaryButton: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    padding: '12px 24px',
    backgroundColor: 'var(--color-surface-strong)',
    color: 'var(--color-text)',
    border: 'none',
    borderRadius: '8px',
    fontSize: '14px',
    fontWeight: '500',
    cursor: 'pointer',
    transition: 'background-color 0.2s'
  },
  secondaryButton: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    padding: '10px 20px',
    backgroundColor: 'transparent',
    color: '#6c757d',
    border: '1px solid #dee2e6',
    borderRadius: '8px',
    fontSize: '14px',
    fontWeight: '500',
    cursor: 'pointer',
    transition: 'all 0.2s'
  },
  details: {
    marginTop: '24px',
    textAlign: 'left'
  },
  detailsSummary: {
    cursor: 'pointer',
    fontWeight: '500',
    marginBottom: '12px',
    color: '#495057'
  },
  errorDetails: {
    backgroundColor: '#f8f9fa',
    padding: '16px',
    borderRadius: '8px',
    fontSize: '12px'
  },
  errorText: {
    backgroundColor: '#e9ecef',
    padding: '12px',
    borderRadius: '4px',
    fontSize: '11px',
    overflow: 'auto',
    maxHeight: '200px',
    fontFamily: 'monospace',
    color: '#495057'
  }
};

// HOC for easier usage
export const withErrorBoundary = (Component, errorBoundaryProps = {}) => {
  const WrappedComponent = (props) => (
    <ErrorBoundary {...errorBoundaryProps}>
      <Component {...props} />
    </ErrorBoundary>
  );
  
  WrappedComponent.displayName = `withErrorBoundary(${Component.displayName || Component.name})`;
  return WrappedComponent;
};

export default ErrorBoundary;