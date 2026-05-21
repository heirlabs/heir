/**
 * Real-time Performance Monitoring Dashboard
 * Provides live performance metrics and health monitoring for production debugging
 */
import React, { useState, useEffect, useMemo } from 'react';
import { 
  Activity, 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  MemoryStick, 
  Monitor,
  TrendingUp,
  TrendingDown,
  Zap,
  Eye,
  EyeOff
} from 'lucide-react';
import { performanceMonitor } from '../../services/performanceMonitor.js';
import { logger } from '../../utils/logger.js';

function PerformanceDashboard({ isVisible, onToggleVisibility }) {
  const [performanceData, setPerformanceData] = useState(null);
  const [logStats, setLogStats] = useState(null);
  const [isMinimized, setIsMinimized] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Update performance data
  useEffect(() => {
    if (!isVisible || !autoRefresh) return;

    const updateData = () => {
      try {
        const perfReport = performanceMonitor.getPerformanceReport();
        const loggerStats = logger.getStats();
        
        setPerformanceData(perfReport);
        setLogStats(loggerStats);
      } catch (error) {
        logger.error('Failed to update performance dashboard', error);
      }
    };

    // Initial update
    updateData();

    // Set up interval
    const interval = setInterval(updateData, 5000); // Update every 5 seconds

    return () => clearInterval(interval);
  }, [isVisible, autoRefresh]);

  // Calculate health score
  const healthScore = useMemo(() => {
    if (!performanceData) return 0;

    let score = 100;
    const { webVitals, errors, memory } = performanceData;

    // Web Vitals scoring
    if (webVitals.LCP > 4000) score -= 20;
    else if (webVitals.LCP > 2500) score -= 10;
    
    if (webVitals.FID > 300) score -= 20;
    else if (webVitals.FID > 100) score -= 10;
    
    if (webVitals.CLS > 0.25) score -= 20;
    else if (webVitals.CLS > 0.1) score -= 10;

    // Error scoring
    if (errors.total > 20) score -= 25;
    else if (errors.total > 10) score -= 15;
    else if (errors.total > 5) score -= 10;

    // Memory scoring
    if (memory && parseFloat(memory.usagePercent) > 85) score -= 15;
    else if (memory && parseFloat(memory.usagePercent) > 70) score -= 10;

    return Math.max(0, Math.min(100, score));
  }, [performanceData]);

  // Get health status
  const getHealthStatus = (score) => {
    if (score >= 80) return { status: 'excellent', color: '#10B981', icon: CheckCircle };
    if (score >= 60) return { status: 'good', color: '#F59E0B', icon: Activity };
    if (score >= 40) return { status: 'poor', color: '#EF4444', icon: AlertTriangle };
    return { status: 'critical', color: '#DC2626', icon: AlertTriangle };
  };

  // Format duration
  const formatDuration = (ms) => {
    if (ms < 1000) return `${Math.round(ms)}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
  };

  // Format bytes
  const formatBytes = (bytes) => {
    if (!bytes) return '0 B';
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(2)} ${sizes[i]}`;
  };

  if (!isVisible) {
    return (
      <button
        onClick={onToggleVisibility}
        style={{
          position: 'fixed',
          bottom: '20px',
          right: '20px',
          background: 'var(--color-surface-strong, #1F2937)',
          color: 'var(--color-text)',
          border: 'none',
          borderRadius: '50%',
          width: '50px',
          height: '50px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          zIndex: 9998,
          boxShadow: '0 4px 12px rgba(0,0,0,0.3)'
        }}
        title="Show Performance Dashboard"
      >
        <Monitor size={24} />
      </button>
    );
  }

  const health = getHealthStatus(healthScore);
  const HealthIcon = health.icon;

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '20px',
        right: '20px',
        width: isMinimized ? '300px' : '600px',
        height: isMinimized ? '60px' : '400px',
        background: 'var(--color-surface-strong, #1F2937)',
        color: 'var(--color-text)',
        borderRadius: '12px',
        boxShadow: '0 10px 25px rgba(0,0,0,0.3)',
        zIndex: 9999,
        border: '1px solid var(--color-border)',
        overflow: 'hidden',
        fontFamily: 'system-ui, sans-serif'
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 16px',
          background: 'var(--color-surface, #374151)',
          borderBottom: isMinimized ? 'none' : '1px solid var(--color-border)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <HealthIcon size={20} color={health.color} />
          <span style={{ fontWeight: '600', fontSize: '14px' }}>
            Performance Monitor
          </span>
          <span
            style={{
              background: health.color + '20',
              color: health.color,
              padding: '2px 8px',
              borderRadius: '12px',
              fontSize: '12px',
              fontWeight: '500'
            }}
          >
            {healthScore}% {health.status}
          </span>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            onClick={() => setAutoRefresh(!autoRefresh)}
            style={{
              background: 'none',
              border: 'none',
              color: autoRefresh ? '#10B981' : '#6B7280',
              cursor: 'pointer',
              padding: '4px'
            }}
            title={autoRefresh ? 'Disable auto-refresh' : 'Enable auto-refresh'}
          >
            <Activity size={16} />
          </button>
          
          <button
            onClick={() => setIsMinimized(!isMinimized)}
            style={{
              background: 'none',
              border: 'none',
              color: '#9CA3AF',
              cursor: 'pointer',
              padding: '4px'
            }}
            title={isMinimized ? 'Expand' : 'Minimize'}
          >
            {isMinimized ? <Eye size={16} /> : <EyeOff size={16} />}
          </button>
          
          <button
            onClick={onToggleVisibility}
            style={{
              background: 'none',
              border: 'none',
              color: '#9CA3AF',
              cursor: 'pointer',
              padding: '4px'
            }}
            title="Close dashboard"
          >
            ×
          </button>
        </div>
      </div>

      {/* Content */}
      {!isMinimized && (
        <div style={{ height: 'calc(100% - 60px)', overflow: 'hidden' }}>
          {/* Tabs */}
          <div
            style={{
              display: 'flex',
              borderBottom: '1px solid var(--color-border)',
              padding: '0 16px'
            }}
          >
            {[
              { id: 'overview', label: 'Overview' },
              { id: 'vitals', label: 'Web Vitals' },
              { id: 'resources', label: 'Resources' },
              { id: 'errors', label: 'Errors' },
              { id: 'memory', label: 'Memory' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: activeTab === tab.id ? '#3B82F6' : '#9CA3AF',
                  padding: '12px 16px',
                  fontSize: '14px',
                  cursor: 'pointer',
                  borderBottom: activeTab === tab.id ? '2px solid #3B82F6' : 'none'
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div
            style={{
              padding: '16px',
              height: 'calc(100% - 50px)',
              overflow: 'auto',
              fontSize: '13px'
            }}
          >
            {activeTab === 'overview' && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                {/* Health Score */}
                <div
                  style={{
                    background: '#374151',
                    borderRadius: '8px',
                    padding: '12px'
                  }}
                >
                  <h4 style={{ margin: '0 0 8px 0', fontSize: '14px', color: '#F3F4F6' }}>
                    Health Score
                  </h4>
                  <div style={{ fontSize: '24px', fontWeight: 'bold', color: health.color }}>
                    {healthScore}%
                  </div>
                  <div style={{ fontSize: '12px', color: '#9CA3AF', textTransform: 'capitalize' }}>
                    {health.status}
                  </div>
                </div>

                {/* API Stats */}
                <div
                  style={{
                    background: '#374151',
                    borderRadius: '8px',
                    padding: '12px'
                  }}
                >
                  <h4 style={{ margin: '0 0 8px 0', fontSize: '14px', color: '#F3F4F6' }}>
                    API Requests
                  </h4>
                  <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#10B981' }}>
                    {logStats?.apiStats?.totalRequests || 0}
                  </div>
                  <div style={{ fontSize: '12px', color: '#9CA3AF' }}>
                    {logStats?.apiStats?.errorRate || '0%'} error rate
                  </div>
                </div>

                {/* Recent Errors */}
                <div
                  style={{
                    background: '#374151',
                    borderRadius: '8px',
                    padding: '12px'
                  }}
                >
                  <h4 style={{ margin: '0 0 8px 0', fontSize: '14px', color: '#F3F4F6' }}>
                    Recent Errors
                  </h4>
                  <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#EF4444' }}>
                    {performanceData?.errors?.recentHour || 0}
                  </div>
                  <div style={{ fontSize: '12px', color: '#9CA3AF' }}>
                    Last hour
                  </div>
                </div>

                {/* Memory Usage */}
                <div
                  style={{
                    background: '#374151',
                    borderRadius: '8px',
                    padding: '12px'
                  }}
                >
                  <h4 style={{ margin: '0 0 8px 0', fontSize: '14px', color: '#F3F4F6' }}>
                    Memory Usage
                  </h4>
                  <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#8B5CF6' }}>
                    {performanceData?.memory?.usagePercent || 0}%
                  </div>
                  <div style={{ fontSize: '12px', color: '#9CA3AF' }}>
                    {formatBytes(performanceData?.memory?.usedHeap)} used
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'vitals' && performanceData && (
              <div style={{ display: 'grid', gap: '12px' }}>
                {[
                  { 
                    key: 'FCP', 
                    label: 'First Contentful Paint', 
                    value: performanceData.webVitals.FCP,
                    good: 1800, 
                    needs: 3000 
                  },
                  { 
                    key: 'LCP', 
                    label: 'Largest Contentful Paint', 
                    value: performanceData.webVitals.LCP,
                    good: 2500, 
                    needs: 4000 
                  },
                  { 
                    key: 'FID', 
                    label: 'First Input Delay', 
                    value: performanceData.webVitals.FID,
                    good: 100, 
                    needs: 300 
                  },
                  { 
                    key: 'CLS', 
                    label: 'Cumulative Layout Shift', 
                    value: performanceData.webVitals.CLS,
                    good: 0.1, 
                    needs: 0.25 
                  }
                ].map(vital => {
                  if (vital.value === null || vital.value === undefined) return null;
                  
                  const status = vital.value <= vital.good ? 'good' : 
                                vital.value <= vital.needs ? 'needs-improvement' : 'poor';
                  const color = status === 'good' ? '#10B981' : 
                               status === 'needs-improvement' ? '#F59E0B' : '#EF4444';

                  return (
                    <div
                      key={vital.key}
                      style={{
                        background: '#374151',
                        borderRadius: '8px',
                        padding: '12px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: '600', color: '#F3F4F6' }}>
                          {vital.label}
                        </div>
                        <div style={{ fontSize: '12px', color: '#9CA3AF', textTransform: 'capitalize' }}>
                          {status.replace('-', ' ')}
                        </div>
                      </div>
                      <div
                        style={{
                          fontSize: '18px',
                          fontWeight: 'bold',
                          color
                        }}
                      >
                        {vital.key === 'CLS' 
                          ? vital.value.toFixed(3) 
                          : formatDuration(vital.value)
                        }
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {activeTab === 'resources' && performanceData && (
              <div>
                <div style={{ marginBottom: '16px' }}>
                  <h4 style={{ margin: '0 0 8px 0', color: '#F3F4F6' }}>Resource Summary</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <div style={{ padding: '8px', background: '#374151', borderRadius: '6px' }}>
                      <div style={{ color: '#9CA3AF', fontSize: '12px' }}>Total Resources</div>
                      <div style={{ color: '#F3F4F6', fontSize: '16px', fontWeight: '600' }}>
                        {performanceData.resourceMetrics.total}
                      </div>
                    </div>
                    <div style={{ padding: '8px', background: '#374151', borderRadius: '6px' }}>
                      <div style={{ color: '#9CA3AF', fontSize: '12px' }}>Slow Resources</div>
                      <div style={{ color: '#EF4444', fontSize: '16px', fontWeight: '600' }}>
                        {performanceData.resourceMetrics.slowResources}
                      </div>
                    </div>
                    <div style={{ padding: '8px', background: '#374151', borderRadius: '6px' }}>
                      <div style={{ color: '#9CA3AF', fontSize: '12px' }}>Transfer Size</div>
                      <div style={{ color: '#8B5CF6', fontSize: '16px', fontWeight: '600' }}>
                        {formatBytes(performanceData.resourceMetrics.totalTransferSize)}
                      </div>
                    </div>
                    <div style={{ padding: '8px', background: '#374151', borderRadius: '6px' }}>
                      <div style={{ color: '#9CA3AF', fontSize: '12px' }}>Avg Duration</div>
                      <div style={{ color: '#10B981', fontSize: '16px', fontWeight: '600' }}>
                        {formatDuration(performanceData.resourceMetrics.averageDuration)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'errors' && performanceData && (
              <div>
                <h4 style={{ margin: '0 0 16px 0', color: '#F3F4F6' }}>Error Summary</h4>
                <div style={{ display: 'grid', gap: '8px' }}>
                  {Object.entries(performanceData.errors.types).map(([type, count]) => (
                    <div
                      key={type}
                      style={{
                        background: '#374151',
                        borderRadius: '6px',
                        padding: '12px',
                        display: 'flex',
                        justifyContent: 'space-between'
                      }}
                    >
                      <span style={{ color: '#F3F4F6', textTransform: 'capitalize' }}>
                        {type.replace('_', ' ')}
                      </span>
                      <span style={{ color: '#EF4444', fontWeight: '600' }}>
                        {count}
                      </span>
                    </div>
                  ))}
                  {Object.keys(performanceData.errors.types).length === 0 && (
                    <div style={{ color: '#10B981', textAlign: 'center', padding: '20px' }}>
                      ✓ No errors detected
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'memory' && performanceData?.memory && (
              <div>
                <h4 style={{ margin: '0 0 16px 0', color: '#F3F4F6' }}>Memory Usage</h4>
                <div style={{ display: 'grid', gap: '12px' }}>
                  <div
                    style={{
                      background: '#374151',
                      borderRadius: '8px',
                      padding: '12px'
                    }}
                  >
                    <div style={{ marginBottom: '8px', color: '#F3F4F6', fontWeight: '600' }}>
                      Heap Usage: {performanceData.memory.usagePercent}%
                    </div>
                    <div
                      style={{
                        background: '#1F2937',
                        borderRadius: '4px',
                        height: '8px',
                        position: 'relative',
                        overflow: 'hidden'
                      }}
                    >
                      <div
                        style={{
                          background: parseFloat(performanceData.memory.usagePercent) > 80 ? '#EF4444' :
                                   parseFloat(performanceData.memory.usagePercent) > 60 ? '#F59E0B' : '#10B981',
                          height: '100%',
                          width: `${performanceData.memory.usagePercent}%`,
                          transition: 'width 0.3s ease'
                        }}
                      />
                    </div>
                  </div>
                  
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <div style={{ padding: '8px', background: '#374151', borderRadius: '6px' }}>
                      <div style={{ color: '#9CA3AF', fontSize: '12px' }}>Used Heap</div>
                      <div style={{ color: '#F3F4F6', fontSize: '14px', fontWeight: '600' }}>
                        {formatBytes(performanceData.memory.usedHeap)}
                      </div>
                    </div>
                    <div style={{ padding: '8px', background: '#374151', borderRadius: '6px' }}>
                      <div style={{ color: '#9CA3AF', fontSize: '12px' }}>Heap Limit</div>
                      <div style={{ color: '#F3F4F6', fontSize: '14px', fontWeight: '600' }}>
                        {formatBytes(performanceData.memory.heapLimit)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default PerformanceDashboard;