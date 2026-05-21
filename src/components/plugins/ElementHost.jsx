import React, { useEffect, useRef, useState } from 'react';
import { API } from '../../config';

/**
 * ElementHost
 * 
 * Container component for hosting plugin UI elements.
 * Provides a sandboxed environment with a controlled API bridge.
 * 
 * For curated (bundled) plugins, renders the component directly.
 * For remote plugins (Phase 3), will use iframe with postMessage API.
 */
export default function ElementHost({ 
  pluginSlug, 
  connection,
  onAction,
  className = '' 
}) {
  const [element, setElement] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const containerRef = useRef(null);

  useEffect(() => {
    loadElement();
  }, [pluginSlug]);

  const loadElement = async () => {
    try {
      setLoading(true);
      setError(null);

      // For MVP, we only support curated/bundled elements
      // In Phase 3, this will fetch remote elements with integrity verification
      const bundledElement = await getBundledElement(pluginSlug);
      
      if (bundledElement) {
        setElement(bundledElement);
      } else {
        setError(`No UI element available for ${pluginSlug}`);
      }
    } catch (err) {
      console.error('Failed to load element:', err);
      setError('Failed to load plugin interface');
    } finally {
      setLoading(false);
    }
  };

  // API bridge for element communication
  const elementApi = {
    // Request data from HEIR
    async request(action, params) {
      if (onAction) {
        return onAction(action, params);
      }
      throw new Error('No action handler configured');
    },

    // Fetch data from the connected provider
    async fetchData(entity, options = {}) {
      const { page = 1, limit = 50, query } = options;
      
      const res = await fetch(
        `${API.INTEGRATIONS}/${pluginSlug}/data/${entity}?${new URLSearchParams({
          page,
          limit,
          ...(query && { query })
        })}`,
        { credentials: 'include' }
      );

      const data = await res.json();
      if (!data.success) {
        throw new Error(data.error?.message || 'Failed to fetch data');
      }
      return data;
    },

    // Get connection status
    getConnectionStatus() {
      return connection?.status || 'disconnected';
    },

    // Get connection config
    getConfig() {
      return connection?.config || {};
    },

    // Trigger sync
    async triggerSync(entities) {
      const res = await fetch(`${API.INTEGRATIONS}/${pluginSlug}/sync`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entities })
      });

      const data = await res.json();
      if (!data.success) {
        throw new Error(data.error?.message || 'Failed to start sync');
      }
      return data.data;
    }
  };

  if (loading) {
    return (
      <div className={`flex items-center justify-center p-8 ${className}`}>
        <div className="animate-spin w-8 h-8 border-2 border-[#cfb53b] border-t-transparent rounded-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className={`p-6 bg-white/5 rounded-lg text-center ${className}`}>
        <p className="text-gray-400">{error}</p>
      </div>
    );
  }

  if (!element) {
    return (
      <div className={`p-6 bg-white/5 rounded-lg text-center ${className}`}>
        <p className="text-gray-400">No interface available for this plugin</p>
      </div>
    );
  }

  // Render the element with API context
  const ElementComponent = element;
  
  return (
    <div ref={containerRef} className={className}>
      <ElementContext.Provider value={elementApi}>
        <ElementComponent 
          api={elementApi}
          connection={connection}
          pluginSlug={pluginSlug}
        />
      </ElementContext.Provider>
    </div>
  );
}

// Context for element API access
export const ElementContext = React.createContext(null);

// Hook for elements to access the API
export function useElementApi() {
  const api = React.useContext(ElementContext);
  if (!api) {
    throw new Error('useElementApi must be used within an ElementHost');
  }
  return api;
}

/**
 * Get bundled element component for a plugin
 * In Phase 3, this will be replaced with dynamic remote loading
 */
async function getBundledElement(pluginSlug) {
  // Map of bundled plugin UI components
  const bundledElements = {
    // Add curated plugin UI components here as they are developed
    // 'salesforce': () => import('./elements/SalesforceElement'),
    // 'wealthbox': () => import('./elements/WealthboxElement'),
  };

  const loader = bundledElements[pluginSlug];
  if (loader) {
    try {
      const module = await loader();
      return module.default;
    } catch (err) {
      console.error(`Failed to load bundled element for ${pluginSlug}:`, err);
      return null;
    }
  }

  // No bundled element available
  return null;
}

/**
 * RemoteElementHost (Phase 3)
 * 
 * For loading remote third-party plugin elements in a sandboxed iframe
 * with postMessage communication.
 */
export function RemoteElementHost({ 
  elementUrl, 
  integrityHash,
  connection,
  onAction,
  className = '' 
}) {
  const iframeRef = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const handleMessage = async (event) => {
      // Verify origin matches element URL
      if (!elementUrl.startsWith(event.origin)) {
        return;
      }

      const { type, id, action, params } = event.data;

      if (type === 'element:ready') {
        setReady(true);
        return;
      }

      if (type === 'element:request' && onAction) {
        try {
          const result = await onAction(action, params);
          iframeRef.current?.contentWindow?.postMessage({
            type: 'element:response',
            id,
            success: true,
            data: result
          }, '*');
        } catch (err) {
          iframeRef.current?.contentWindow?.postMessage({
            type: 'element:response',
            id,
            success: false,
            error: err.message
          }, '*');
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [elementUrl, onAction]);

  // Send connection info when ready
  useEffect(() => {
    if (ready && iframeRef.current) {
      iframeRef.current.contentWindow?.postMessage({
        type: 'element:init',
        connection: {
          status: connection?.status,
          config: connection?.config
        }
      }, '*');
    }
  }, [ready, connection]);

  return (
    <div className={className}>
      <iframe
        ref={iframeRef}
        src={elementUrl}
        sandbox="allow-scripts allow-same-origin"
        className="w-full h-full border-0"
        title="Plugin Element"
      />
    </div>
  );
}
