import React from 'react';
import { AlertTriangle, RefreshCw, ArrowLeft } from 'lucide-react';

/**
 * Error boundary component specifically for dashboard sections
 * Provides fallback UI when a section component crashes
 */
class SectionErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null
    };
  }

  static getDerivedStateFromError(error) {
    // Update state so the next render will show the fallback UI
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    // Log the error for debugging
    console.error('Section Error Boundary caught an error:', error);
    console.error('Error Info:', errorInfo);
    
    this.setState({
      error,
      errorInfo
    });

    // Report error to error tracking service if available
    if (this.props.onError) {
      this.props.onError(error, errorInfo, this.props.sectionName);
    }
  }

  handleRetry = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null
    });
  };

  render() {
    if (this.state.hasError) {
      const sectionName = this.props.sectionName || 'section';
      const onBackToDashboard = this.props.onBackToDashboard;
      
      return (
        <div style={{
          minHeight: '100vh',
          background: 'var(--color-bg)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2rem'
        }}>
          <div style={{
            background: 'var(--color-surface)',
            border: '1px solid var(--color-border)',
            borderRadius: '16px',
            padding: '3rem',
            maxWidth: '500px',
            width: '100%',
            textAlign: 'center',
            boxShadow: '0 10px 40px var(--color-shadow)'
          }}>
            <div style={{
              background: 'var(--color-error-bg)',
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 2rem',
              border: '3px solid var(--color-error-border)'
            }}>
              <AlertTriangle size={28} color="var(--color-error)" />
            </div>

            <h2 style={{
              fontSize: '1.8rem',
              marginBottom: '1rem',
              color: 'var(--color-text)'
            }}>
              Oops! Something went wrong
            </h2>

            <p style={{
              color: 'var(--color-text-subtle)',
              marginBottom: '2rem',
              lineHeight: '1.6'
            }}>
              The {sectionName} section encountered an unexpected error and couldn't load properly. 
              This is usually a temporary issue.
            </p>

            <div style={{
              background: 'var(--color-warning-bg)',
              border: '1px solid var(--color-warning-border)',
              borderRadius: '8px',
              padding: '1rem',
              marginBottom: '2rem',
              fontSize: '0.9rem',
              color: 'var(--color-warning-text)',
              textAlign: 'left'
            }}>
              <strong>Technical Details:</strong>
              <br />
              {this.state.error?.message || 'Unknown error occurred'}
            </div>

            <div style={{
              display: 'flex',
              gap: '1rem',
              justifyContent: 'center',
              flexWrap: 'wrap'
            }}>
              <button
                onClick={this.handleRetry}
                style={{
                  background: 'var(--color-accent)',
                  color: 'var(--color-text)',
                  border: 'none',
                  padding: '0.75rem 1.5rem',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontWeight: '600',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'var(--color-accent-strong)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'var(--color-accent)';
                }}
              >
                <RefreshCw size={16} />
                Try Again
              </button>

              {onBackToDashboard && (
                <button
                  onClick={onBackToDashboard}
                  style={{
                    background: 'var(--color-surface)',
                    color: 'var(--color-text)',
                    border: '1px solid var(--color-border)',
                    padding: '0.75rem 1.5rem',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontWeight: '600',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    transition: 'all 0.2s'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'var(--color-surface-hover)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'var(--color-surface)';
                  }}
                >
                  <ArrowLeft size={16} />
                  Back to Dashboard
                </button>
              )}
            </div>

            {process.env.NODE_ENV === 'development' && this.state.errorInfo && (
              <details style={{
                marginTop: '2rem',
                textAlign: 'left',
                background: 'var(--color-bg-secondary)',
                border: '1px solid var(--color-border)',
                borderRadius: '8px',
                padding: '1rem'
              }}>
                <summary style={{ cursor: 'pointer', fontWeight: '600', marginBottom: '0.5rem' }}>
                  Debug Information (Development Only)
                </summary>
                <pre style={{
                  fontSize: '0.8rem',
                  overflow: 'auto',
                  background: 'var(--color-surface)',
                  padding: '1rem',
                  borderRadius: '4px',
                  margin: '0.5rem 0'
                }}>
                  {this.state.error?.stack}
                </pre>
                <pre style={{
                  fontSize: '0.8rem',
                  overflow: 'auto',
                  background: 'var(--color-surface)',
                  padding: '1rem',
                  borderRadius: '4px',
                  margin: '0.5rem 0'
                }}>
                  {this.state.errorInfo?.componentStack}
                </pre>
              </details>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default SectionErrorBoundary;