import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { API } from '../../config.js';

/**
 * Debounce helper
 */
function debounce(fn, delay) {
  let timeoutId;
  return (...args) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  };
}

/**
 * Hook for managing swarm state including agents, sessions, and credits
 * Includes WebSocket connection for real-time updates
 */
export function useSwarmState() {
  const [agents, setAgents] = useState([]);
  const [session, setSession] = useState(null);
  const [credits, setCredits] = useState({ balance: 0, unlimited: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [connected, setConnected] = useState(false);
  const wsRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  
  // User context for jurisdiction, cultural/faith framework, and interview data
  const [userContext, setUserContext] = useState(() => {
    const saved = localStorage.getItem('swarm_user_context');
    return saved ? JSON.parse(saved) : {
      jurisdiction: '',
      legalFramework: '',
      culturalTradition: '',
      // Interview data (populated after interview completion)
      interviewAnswers: null,
      interviewSummary: null,
      interviewInsights: null,
      // Orchestration result (populated after orchestration completion)
      orchestrationResult: null,
    };
  });

  // Interview progress state with localStorage persistence
  const [interviewProgress, setInterviewProgress] = useState(() => {
    const saved = localStorage.getItem('swarm_interview_progress');
    return saved ? JSON.parse(saved) : null;
  });

  // Persist context to localStorage
  const updateUserContext = useCallback((newContext) => {
    setUserContext(prev => {
      const updated = { ...prev, ...newContext };
      localStorage.setItem('swarm_user_context', JSON.stringify(updated));
      return updated;
    });
  }, []);

  // Debounced auto-save for interview progress (2 seconds)
  const saveInterviewProgress = useMemo(() =>
    debounce(async (progress) => {
      // Save to localStorage first
      localStorage.setItem('swarm_interview_progress', JSON.stringify({
        ...progress,
        savedAt: new Date().toISOString()
      }));
      setInterviewProgress(progress);

      // Also persist to backend if session exists
      if (session?.sessionId) {
        try {
          await fetch(`${API.URL}/api/swarm/session/progress`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
              sessionId: session.sessionId,
              progress
            })
          });
        } catch (err) {
          console.error('Failed to save progress to backend:', err);
        }
      }
    }, 2000),
  [session?.sessionId]);

  // Clear interview progress
  const clearInterviewProgress = useCallback(() => {
    localStorage.removeItem('swarm_interview_progress');
    setInterviewProgress(null);
  }, []);

  // WebSocket connection for real-time updates (disabled in dev - enable when WS server is ready)
  useEffect(() => {
    // Skip WebSocket connection entirely in development to avoid console errors
    // Real-time updates will work via polling or when WebSocket server is properly configured
    const ENABLE_WEBSOCKET = false; // Set to true when WebSocket server is ready
    
    if (!ENABLE_WEBSOCKET) {
      // Use static mode - no real-time updates needed for testing
      return;
    }
    
    let reconnectAttempts = 0;
    const maxReconnectAttempts = 3;
    
    const connectWebSocket = () => {
      // Skip if max attempts reached
      if (reconnectAttempts >= maxReconnectAttempts) {
        return;
      }
      
      const wsUrl = API.URL.replace('http', 'ws') + '/api/ws/swarm-activity';
      
      try {
        wsRef.current = new WebSocket(wsUrl);
        
        wsRef.current.onopen = () => {
          setConnected(true);
          reconnectAttempts = 0;
          
          const token = localStorage.getItem('token');
          if (token) {
            wsRef.current.send(JSON.stringify({ type: 'auth', token }));
          }
        };
        
        wsRef.current.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            handleWebSocketMessage(data);
          } catch (err) {
            // Silently ignore parse errors
          }
        };
        
        wsRef.current.onclose = () => {
          setConnected(false);
          reconnectAttempts++;
          
          if (reconnectAttempts < maxReconnectAttempts) {
            const delay = 3000 * Math.pow(2, reconnectAttempts - 1);
            reconnectTimeoutRef.current = setTimeout(connectWebSocket, delay);
          }
        };
        
        wsRef.current.onerror = () => {};
      } catch (err) {
        // Silent failure
      }
    };

    const handleWebSocketMessage = (data) => {
      switch (data.type) {
        case 'connected':
          if (data.agents) {
            setAgents(data.agents);
          }
          break;
          
        case 'agent_status_update':
          setAgents(prev => prev.map(a => 
            a.id === data.agentId 
              ? { ...a, status: data.status, currentSession: data.sessionId }
              : a
          ));
          break;
          
        case 'delegation':
          setAgents(prev => prev.map(a => {
            if (a.id === data.fromAgent) return { ...a, status: 'available', currentSession: null };
            if (a.id === data.toAgent) return { ...a, status: 'active', currentSession: session?.sessionId };
            return a;
          }));
          break;
          
        case 'session_started':
          // Handle if this is our session
          break;
          
        case 'session_ended':
          if (session?.sessionId === data.sessionId) {
            setSession(null);
            setAgents(prev => prev.map(a => ({ ...a, status: 'available', currentSession: null })));
          }
          break;
          
        case 'ping':
          wsRef.current?.send(JSON.stringify({ type: 'pong' }));
          break;
      }
    };

    connectWebSocket();

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [session?.sessionId]);

  // Fetch initial data
  useEffect(() => {
    const fetchData = async () => {
      console.log('[Swarm] Fetching initial data, API.URL:', API.URL);
      try {
        setLoading(true);

        // Fetch agents and layout
        const [agentsRes, creditsRes] = await Promise.all([
          fetch(`${API.URL}/api/swarm/agents/status`, { credentials: 'include' }),
          fetch(`${API.URL}/api/swarm/credits/wallet`, { credentials: 'include' })
        ]);

        console.log('[Swarm] agentsRes.ok:', agentsRes.ok, 'status:', agentsRes.status);

        if (agentsRes.ok) {
          const agentsData = await agentsRes.json();
          const agents = agentsData.data?.agents;
          console.log('[Swarm] API returned agents:', agents?.length || 0);
          // Fall back to static agents if API returns empty/null
          const finalAgents = agents && agents.length > 0 ? agents : getStaticAgents();
          console.log('[Swarm] Setting agents:', finalAgents.length);
          setAgents(finalAgents);
        } else {
          // API failed (401, 500, etc) - use static fallback
          console.log('[Swarm] API unavailable (status:', agentsRes.status, '), using static agents');
          setAgents(getStaticAgents());
        }

        if (creditsRes.ok) {
          const creditsData = await creditsRes.json();
          setCredits({
            balance: creditsData.data?.balance || 0,
            unlimited: creditsData.data?.unlimited || false,
            testMode: creditsData.data?.testMode || false,
            estimatedSessions: creditsData.data?.estimatedSessionsRemaining
          });
        }
        
        setError(null);
      } catch (err) {
        console.error('Error fetching swarm data:', err);
        setError(err.message);
        // Use static fallback
        setAgents(getStaticAgents());
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Start a new session
  const startSession = useCallback(async (topic) => {
    try {
      const response = await fetch(`${API.URL}/api/swarm/session/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ topic })
      });
      
      if (!response.ok) throw new Error('Failed to start session');
      
      const data = await response.json();
      setSession(data.data);
      
      // Subscribe to session updates via WebSocket
      if (wsRef.current?.readyState === 1) {
        wsRef.current.send(JSON.stringify({
          type: 'subscribe_session',
          sessionId: data.data.sessionId
        }));
      }
      
      // Update lead advisor status
      setAgents(prev => prev.map(a => 
        a.id === 'lead_wealth_advisor' 
          ? { ...a, status: 'active', currentSession: data.data.sessionId }
          : a
      ));
      
      return data.data;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  // End current session
  const endSession = useCallback(async () => {
    if (!session?.sessionId) return;
    
    try {
      const response = await fetch(`${API.URL}/api/swarm/session/end`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ sessionId: session.sessionId })
      });
      
      if (!response.ok) throw new Error('Failed to end session');
      
      const data = await response.json();
      setSession(null);
      
      // Reset all agents to available
      setAgents(prev => prev.map(a => ({ ...a, status: 'available', currentSession: null })));
      
      // Refresh credits
      const creditsRes = await fetch(`${API.URL}/api/swarm/credits/wallet`, { credentials: 'include' });
      if (creditsRes.ok) {
        const creditsData = await creditsRes.json();
        setCredits({
          balance: creditsData.data?.balance || 0,
          unlimited: creditsData.data?.unlimited || false
        });
      }
      
      return data.data;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, [session]);

  // Select an agent (for chat)
  const selectAgent = useCallback((agentId) => {
    setAgents(prev => prev.map(a => ({
      ...a,
      selected: a.id === agentId
    })));
    
    return agents.find(a => a.id === agentId);
  }, [agents]);

  // Update agent status (for real-time updates)
  const updateAgentStatus = useCallback((agentId, status) => {
    setAgents(prev => prev.map(a =>
      a.id === agentId ? { ...a, ...status } : a
    ));
  }, []);

  // Refresh credits balance
  const refreshCredits = useCallback(async () => {
    try {
      const creditsRes = await fetch(`${API.URL}/api/swarm/credits/wallet`, { credentials: 'include' });
      if (creditsRes.ok) {
        const creditsData = await creditsRes.json();
        setCredits({
          balance: creditsData.data?.balance || 0,
          unlimited: creditsData.data?.unlimited || false,
          testMode: creditsData.data?.testMode || false,
          estimatedSessions: creditsData.data?.estimatedSessionsRemaining
        });
      }
    } catch (err) {
      console.error('Error refreshing credits:', err);
    }
  }, []);

  // Resume a paused session
  const resumeSession = useCallback(async (sessionId) => {
    try {
      const response = await fetch(`${API.URL}/api/swarm/session/resume`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ sessionId })
      });

      if (!response.ok) throw new Error('Failed to resume session');

      const data = await response.json();
      setSession(data.data);

      // Update agent status
      if (data.data.currentAgent) {
        setAgents(prev => prev.map(a =>
          a.id === data.data.currentAgent
            ? { ...a, status: 'active', currentSession: sessionId }
            : a
        ));
      }

      return data.data;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  return {
    agents,
    session,
    credits,
    loading,
    error,
    connected,
    userContext,
    updateUserContext,
    interviewProgress,
    saveInterviewProgress,
    clearInterviewProgress,
    startSession,
    endSession,
    selectAgent,
    updateAgentStatus,
    refreshCredits,
    resumeSession
  };
}

/**
 * Static agent list fallback
 */
function getStaticAgents() {
  return [
    // Row A - Leadership & Legal
    { id: 'lead_wealth_advisor', name: 'Lead Wealth Advisor', role: 'orchestrator', office: 'A1', color: '#4F46E5', status: 'available' },
    { id: 'estate_attorney', name: 'Estate Planning Attorney', role: 'specialist', office: 'A2', color: '#7C3AED', status: 'available' },
    { id: 'tax_specialist', name: 'Tax Specialist', role: 'specialist', office: 'A3', color: '#2563EB', status: 'available' },
    { id: 'trust_officer', name: 'Trust Officer', role: 'specialist', office: 'A4', color: '#0891B2', status: 'available' },
    // Row B - Wealth & Business
    { id: 'wealth_manager', name: 'Wealth Manager', role: 'specialist', office: 'B1', color: '#059669', status: 'available' },
    { id: 'portfolio_manager', name: 'Portfolio Manager', role: 'specialist', office: 'B2', color: '#65A30D', status: 'available' },
    { id: 'family_wealth_strategist', name: 'Family Wealth Strategist', role: 'specialist', office: 'B3', color: '#CA8A04', status: 'available' },
    { id: 'business_succession_planner', name: 'Business Succession Planner', role: 'specialist', office: 'B4', color: '#EA580C', status: 'available' },
    // Row C - Specialized Services
    { id: 'philanthropy_advisor', name: 'Philanthropy Advisor', role: 'specialist', office: 'C1', color: '#DC2626', status: 'available' },
    { id: 'private_banker', name: 'Private Banker', role: 'specialist', office: 'C2', color: '#DB2777', status: 'available' },
    { id: 'digital_assets_specialist', name: 'Digital Assets Specialist', role: 'specialist', office: 'C3', color: '#6366F1', status: 'available' },
    { id: 'cross_border_specialist', name: 'Cross-Border Specialist', role: 'specialist', office: 'C4', color: '#EF4444', status: 'available' },
    // Row D - Asset Specialists & Secular
    { id: 'insurance_specialist', name: 'Insurance Specialist', role: 'specialist', office: 'D1', color: '#14B8A6', status: 'available' },
    { id: 'real_estate_specialist', name: 'Real Estate Specialist', role: 'specialist', office: 'D2', color: '#F59E0B', status: 'available' },
    { id: 'secular_advisor', name: 'Secular Law Advisor', role: 'faith_specialist', office: 'D3', color: '#64748B', status: 'available' },
    { id: 'christian_advisor', name: 'Christian Stewardship Advisor', role: 'faith_specialist', office: 'D4', color: '#7C3AED', status: 'available' },
    // Row E - Faith/Cultural Specialists (Abrahamic & Eastern)
    { id: 'islamic_scholar', name: 'Islamic Finance Scholar', role: 'faith_specialist', office: 'E1', color: '#9333EA', status: 'available' },
    { id: 'jewish_scholar', name: 'Jewish Law Scholar', role: 'faith_specialist', office: 'E2', color: '#1E40AF', status: 'available' },
    { id: 'hindu_advisor', name: 'Hindu Law Advisor', role: 'faith_specialist', office: 'E3', color: '#DC2626', status: 'available' },
    { id: 'chinese_advisor', name: 'Chinese Tradition Advisor', role: 'faith_specialist', office: 'E4', color: '#EA580C', status: 'available' },
    // Row F - Faith/Cultural Specialists (Regional)
    { id: 'japanese_advisor', name: 'Japanese Law Advisor', role: 'faith_specialist', office: 'F1', color: '#DB2777', status: 'available' },
    { id: 'african_customary_advisor', name: 'African Customary Advisor', role: 'faith_specialist', office: 'F2', color: '#059669', status: 'available' },
    { id: 'indigenous_advisor', name: 'Indigenous Law Advisor', role: 'faith_specialist', office: 'F3', color: '#0891B2', status: 'available' },
  ];
}

export default useSwarmState;
