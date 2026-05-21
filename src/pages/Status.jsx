import React, { useState, useEffect } from 'react';
import { Activity, AlertTriangle, CheckCircle, XCircle, RefreshCw, Server, Database, CreditCard, Mail, MessageSquare, Shield, Globe, Clock, TrendingUp } from 'lucide-react';
import { API } from '../config';

const Status = () => {
  const [healthData, setHealthData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [history, setHistory] = useState([]);

  const SERVICE_DESCRIPTIONS = {
    'MongoDB': 'Database storing all user data and contracts',
    'Stripe': 'Payment processing for subscriptions',
    'System': 'Server resources and performance',
    'Infura': 'Ethereum blockchain connectivity',
    'Alchemy': 'Multi-chain blockchain infrastructure',
    'Brevo': 'Email notification service',
    'Twilio': 'SMS notification service'
  };

  const SERVICE_ICONS = {
    'MongoDB': Database,
    'Stripe': CreditCard,
    'System': Server,
    'Infura': Globe,
    'Alchemy': Globe,
    'Brevo': Mail,
    'Twilio': MessageSquare
  };

  const fetchHealthData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Fetch main health data with timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout
      
      const response = await fetch(`${API.URL}/api/health/health`, {
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
        }
      });
      clearTimeout(timeoutId);
      
      if (!response.ok) {
        throw new Error(`Health check failed: ${response.status} ${response.statusText}`);
      }
      
      const data = await response.json();
      
      // Validate response structure
      if (!data || typeof data !== 'object') {
        throw new Error('Invalid health data format received');
      }
      
      if (!data.services || !Array.isArray(data.services)) {
        throw new Error('Invalid services data in health response');
      }
      
      // Validate each service object
      const validatedServices = data.services.map(service => {
        if (!service.service || !service.status) {
          console.warn('Invalid service data:', service);
          return {
            service: 'Unknown',
            status: 'unknown',
            message: 'Invalid data',
            responseTime: null
          };
        }
        return service;
      });
      
      setHealthData({
        ...data,
        services: validatedServices
      });
      setLastUpdate(new Date());

      // Fetch history (non-critical, don't fail if this errors)
      try {
        const historyResponse = await fetch(`${API.URL}/api/health/history`, {
          headers: { 'Content-Type': 'application/json' }
        });
        
        if (historyResponse.ok) {
          const historyData = await historyResponse.json();
          if (historyData && Array.isArray(historyData.history)) {
            setHistory(historyData.history);
          }
        }
      } catch (historyErr) {
        console.warn('Failed to fetch history:', historyErr);
        // Don't set main error for history failures
      }
    } catch (err) {
      const errorMessage = err.name === 'AbortError' 
        ? 'Health check timed out - services may be slow or unavailable'
        : `Failed to fetch health status: ${err.message}`;
      
      setError(errorMessage);
      setHealthData(null);
      console.error('Health check error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Initial fetch
    fetchHealthData();

    // Auto-refresh every 30 seconds if enabled
    let interval = null;
    if (autoRefresh) {
      interval = setInterval(() => {
        // Only refresh if not currently loading
        if (!loading) {
          fetchHealthData();
        }
      }, 30000);
    }
    
    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [autoRefresh]);

  const getStatusColor = (status) => {
    switch(status) {
      case 'healthy': return 'bg-green-500';
      case 'degraded': return 'bg-yellow-500';
      case 'down': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusIcon = (status) => {
    switch(status) {
      case 'healthy': return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'degraded': return <AlertTriangle className="w-5 h-5 text-yellow-500" />;
      case 'down': return <XCircle className="w-5 h-5 text-red-500" />;
      default: return null;
    }
  };

  const getOverallStatusMessage = () => {
    if (!healthData) return 'Loading...';
    switch(healthData.status) {
      case 'healthy': return 'All Systems Operational';
      case 'degraded': return 'Partial Service Disruption';
      case 'down': return 'Major Service Outage';
      default: return 'Unknown Status';
    }
  };

  const calculateUptime = () => {
    if (!history || history.length === 0) return '100%';
    const healthyCount = history.filter(h => h.status === 'healthy').length;
    return `${Math.round((healthyCount / history.length) * 100)}%`;
  };

  const formatResponseTime = (time) => {
    if (!time) return 'N/A';
    return `${time}ms`;
  };

  return (
    <div className="min-h-screen" style={{ background: 'var(--color-bg)', color: 'var(--color-text)' }}>
      {/* Header */}
      <div className="border-b" style={{ borderColor: 'var(--color-border)' }}>
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Activity className="w-8 h-8 text-indigo-500" />
              <div>
                <h1 className="text-2xl font-bold">HEIR Status</h1>
                <p style={{ color: 'var(--color-text-muted)' }}>Real-time system health monitoring</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={fetchHealthData}
                disabled={loading}
                className="p-2 rounded-lg transition-colors disabled:opacity-50"
              >
                <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
              </button>
              <button
                onClick={() => setAutoRefresh(!autoRefresh)}
                className={`px-4 py-2 rounded-lg transition-colors ${
                  autoRefresh ? 'bg-indigo-600 hover:bg-indigo-700' : ''
                }`}
                style={!autoRefresh ? { background: 'var(--color-surface-strong)' } : undefined}
              >
                Auto-refresh: {autoRefresh ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Overall Status Banner */}
      <div className={`${healthData ? getStatusColor(healthData.status) : ''} bg-opacity-20 border-b`} style={{ borderColor: 'var(--color-border)', ...(!healthData ? { background: 'var(--color-surface-strong)' } : {}) }}>
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              {healthData && getStatusIcon(healthData.status)}
              <div>
                <h2 className="text-3xl font-bold">{getOverallStatusMessage()}</h2>
                {lastUpdate && (
                  <p className="text-sm opacity-75 mt-1">
                    Last checked: {lastUpdate.toLocaleTimeString()}
                  </p>
                )}
              </div>
            </div>
            <div className="text-right">
              <div className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Uptime (24h)</div>
              <div className="text-2xl font-bold">{calculateUptime()}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="container mx-auto px-4 mt-6">
          <div className="bg-red-900 bg-opacity-20 border border-red-800 rounded-lg p-4">
            <div className="flex items-center gap-3 mb-2">
              <XCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
              <div>
                <div className="font-semibold">Connection Error</div>
                <div className="text-sm opacity-90">{error}</div>
              </div>
            </div>
            <div className="mt-3 pt-3 border-t border-red-800">
              <button
                onClick={fetchHealthData}
                className="px-4 py-2 bg-red-800 hover:bg-red-700 rounded-lg transition-colors text-sm"
              >
                Retry Connection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Service Status Grid */}
      {healthData && (
        <div className="container mx-auto px-4 py-8">
          <h3 className="text-xl font-semibold mb-6">Service Status</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {healthData.services.map((service) => {
              const Icon = SERVICE_ICONS[service.service] || Server;
              return (
                <div key={service.service} className="rounded-lg p-6 transition-colors" style={{ background: 'var(--color-bg-secondary)', border: '1px solid var(--color-border)' }}>
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <Icon className="w-6 h-6" style={{ color: 'var(--color-text-muted)' }} />
                      <div>
                        <h4 className="font-semibold">{service.service}</h4>
                        <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                          {SERVICE_DESCRIPTIONS[service.service]}
                        </p>
                      </div>
                    </div>
                    {getStatusIcon(service.status)}
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Status</span>
                      <span className={`text-sm font-medium ${
                        service.status === 'healthy' ? 'text-green-500' :
                        service.status === 'degraded' ? 'text-yellow-500' : 'text-red-500'
                      }`}>
                        {service.status.toUpperCase()}
                      </span>
                    </div>
                    
                    {service.responseTime && (
                      <div className="flex justify-between items-center">
                        <span className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Response Time</span>
                        <span className="text-sm">
                          {formatResponseTime(service.responseTime)}
                        </span>
                      </div>
                    )}
                    
                    <div className="flex justify-between items-center">
                      <span className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Message</span>
                      <span className="text-sm text-right truncate ml-2" title={service.message}>
                        {service.message}
                      </span>
                    </div>

                    {/* Service-specific details */}
                    {service.details && service.service === 'System' && (
                      <div className="mt-3 pt-3 border-t" style={{ borderColor: 'var(--color-border)' }}>
                        <div className="text-xs space-y-1">
                          <div className="flex justify-between">
                            <span style={{ color: 'var(--color-text-muted)' }}>Memory</span>
                            <span>{service.details.memory.percentage}% used</span>
                          </div>
                          <div className="flex justify-between">
                            <span style={{ color: 'var(--color-text-muted)' }}>CPU Load</span>
                            <span>{service.details.cpu.loadAverage[0]}</span>
                          </div>
                          <div className="flex justify-between">
                            <span style={{ color: 'var(--color-text-muted)' }}>Uptime</span>
                            <span>{service.details.uptime} min</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Status bar */}
                  <div className="mt-4 h-2 rounded-full overflow-hidden" style={{ background: 'var(--color-surface-strong)' }}>
                    <div className={`h-full ${getStatusColor(service.status)} transition-all duration-300`} 
                         style={{ width: service.status === 'healthy' ? '100%' : service.status === 'degraded' ? '60%' : '20%' }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Summary Stats */}
          {healthData.summary && (
            <div className="mt-8 grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="rounded-lg p-4" style={{ background: 'var(--color-bg-secondary)', border: '1px solid var(--color-border)' }}>
                <div className="flex items-center gap-3">
                  <Shield className="w-5 h-5" style={{ color: 'var(--color-text-muted)' }} />
                  <div>
                    <div className="text-2xl font-bold">{healthData.summary.total}</div>
                    <div className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Total Services</div>
                  </div>
                </div>
              </div>
              
              <div className="rounded-lg p-4" style={{ background: 'var(--color-bg-secondary)', border: '1px solid var(--color-border)' }}>
                <div className="flex items-center gap-3">
                  <CheckCircle className="w-5 h-5 text-green-500" />
                  <div>
                    <div className="text-2xl font-bold text-green-500">{healthData.summary.healthy}</div>
                    <div className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Healthy</div>
                  </div>
                </div>
              </div>
              
              <div className="rounded-lg p-4" style={{ background: 'var(--color-bg-secondary)', border: '1px solid var(--color-border)' }}>
                <div className="flex items-center gap-3">
                  <AlertTriangle className="w-5 h-5 text-yellow-500" />
                  <div>
                    <div className="text-2xl font-bold text-yellow-500">{healthData.summary.degraded}</div>
                    <div className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Degraded</div>
                  </div>
                </div>
              </div>
              
              <div className="rounded-lg p-4" style={{ background: 'var(--color-bg-secondary)', border: '1px solid var(--color-border)' }}>
                <div className="flex items-center gap-3">
                  <XCircle className="w-5 h-5 text-red-500" />
                  <div>
                    <div className="text-2xl font-bold text-red-500">{healthData.summary.down}</div>
                    <div className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Down</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Recent History */}
          {history && history.length > 0 && (
            <div className="mt-8">
              <h3 className="text-xl font-semibold mb-4">Recent History</h3>
              <div className="rounded-lg overflow-hidden" style={{ background: 'var(--color-bg-secondary)', border: '1px solid var(--color-border)' }}>
                <div className="max-h-64 overflow-y-auto">
                  {history.slice(0, 10).map((check, index) => (
                    <div key={index} className="flex items-center justify-between p-3 border-b transition-colors" style={{ borderColor: 'var(--color-border)' }}>
                      <div className="flex items-center gap-3">
                        {getStatusIcon(check.status)}
                        <div>
                          <div className="font-medium">{check.status === 'healthy' ? 'All systems operational' : `${check.services.filter(s => s.status !== 'healthy').length} services affected`}</div>
                          <div className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                            {new Date(check.timestamp).toLocaleString()}
                          </div>
                        </div>
                      </div>
                      <div className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
                        {check.services.filter(s => s.status === 'healthy').length}/{check.services.length} healthy
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Footer */}
      <div className="border-t mt-auto" style={{ borderColor: 'var(--color-border)' }}>
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between text-sm" style={{ color: 'var(--color-text-muted)' }}>
            <div>© 2024 HEIR. All rights reserved.</div>
            <div className="flex items-center gap-4">
              <a href="https://heir.es" className="transition-colors" style={{ color: 'var(--color-text-muted)' }}>Main Site</a>
              <a href="https://docs.heir.es" className="transition-colors" style={{ color: 'var(--color-text-muted)' }}>Documentation</a>
              <a href="mailto:support@heir.es" className="transition-colors" style={{ color: 'var(--color-text-muted)' }}>Support</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Status;