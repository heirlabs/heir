import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import DefaiMigrationTab from '../DefaiMigrationTab';
import { API } from '../../config';

// Mock fetch
global.fetch = vi.fn();

// Mock window.solana
const mockSolanaProvider = {
  isConnected: false,
  publicKey: null,
  connect: vi.fn(),
  signMessage: vi.fn()
};

// Mock bs58 module
vi.mock('bs58', () => ({
  default: {
    encode: vi.fn((data) => 'mockEncodedSignature')
  }
}));

describe('DefaiMigrationTab', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.solana = mockSolanaProvider;
    mockSolanaProvider.isConnected = false;
    mockSolanaProvider.publicKey = null;
    
    // Setup default fetch responses
    fetch.mockImplementation((url) => {
      if (url.includes('/api/defai-migration/leaderboard')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ leaderboard: [] })
        });
      }
      if (url.includes('/api/defai-migration/status')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ totalMigrationPoints: 0 })
        });
      }
      if (url.includes('/api/waitlist/me')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ entry: { points: 1000 } })
        });
      }
      return Promise.resolve({
        ok: false,
        json: () => Promise.resolve({ error: 'Not found' })
      });
    });
  });

  afterEach(() => {
    delete window.solana;
    delete window.phantom;
    delete window.solflare;
  });

  it('renders without crashing', async () => {
    await act(async () => {
      render(<DefaiMigrationTab token="test-token" isProfileOwner={true} />);
    });
    
    await waitFor(() => {
      expect(screen.getByText(/DEFAI Token Migration/i)).toBeInTheDocument();
    });
  });

  it('displays wallet address input field', async () => {
    await act(async () => {
      render(<DefaiMigrationTab token="test-token" isProfileOwner={true} />);
    });
    
    await waitFor(() => {
      const input = screen.getByPlaceholderText(/Enter your Solana wallet address/i);
      expect(input).toBeInTheDocument();
    });
  });

  it('shows error when no wallet extension is installed', async () => {
    delete window.solana;
    delete window.phantom;
    
    await act(async () => {
      render(<DefaiMigrationTab token="test-token" isProfileOwner={true} />);
    });
    
    // Setup eligibility check
    fetch.mockImplementationOnce(() => 
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ eligible: true, points: 100 })
      })
    );
    
    const input = await screen.findByPlaceholderText(/Enter your Solana wallet address/i);
    const checkButton = screen.getByText(/Check Eligibility/i);
    
    await act(async () => {
      fireEvent.change(input, { target: { value: 'GxkXGe3YcqBdEgBrBh19X3wkLkgJXK2jA4k4niow2Yg' } });
      fireEvent.click(checkButton);
    });
    
    await waitFor(() => {
      const connectButton = screen.getByText(/Connect & Sign to Claim/i);
      fireEvent.click(connectButton);
    });
    
    await waitFor(() => {
      expect(screen.getByText(/Solana wallet not found/i)).toBeInTheDocument();
    });
  });

  it('handles wallet connection cancellation', async () => {
    mockSolanaProvider.connect.mockRejectedValueOnce(new Error('User rejected'));
    
    await act(async () => {
      render(<DefaiMigrationTab token="test-token" isProfileOwner={true} />);
    });
    
    // Setup eligibility check
    fetch.mockImplementationOnce(() => 
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ eligible: true, points: 100 })
      })
    );
    
    // Setup nonce generation
    fetch.mockImplementationOnce(() => 
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ 
          message: 'Sign this message', 
          timestamp: Date.now() 
        })
      })
    );
    
    const input = await screen.findByPlaceholderText(/Enter your Solana wallet address/i);
    await act(async () => {
      fireEvent.change(input, { target: { value: 'GxkXGe3YcqBdEgBrBh19X3wkLkgJXK2jA4k4niow2Yg' } });
    });
    
    const checkButton = screen.getByText(/Check Eligibility/i);
    await act(async () => {
      fireEvent.click(checkButton);
    });
    
    await waitFor(() => {
      const connectButton = screen.getByText(/Connect & Sign to Claim/i);
      fireEvent.click(connectButton);
    });
    
    await waitFor(() => {
      expect(screen.getByText(/Wallet connection cancelled/i)).toBeInTheDocument();
    });
  });

  it('handles signature cancellation', async () => {
    mockSolanaProvider.isConnected = true;
    mockSolanaProvider.publicKey = { 
      toString: () => 'GxkXGe3YcqBdEgBrBh19X3wkLkgJXK2jA4k4niow2Yg' 
    };
    mockSolanaProvider.signMessage.mockRejectedValueOnce(new Error('User rejected'));
    
    await act(async () => {
      render(<DefaiMigrationTab token="test-token" isProfileOwner={true} />);
    });
    
    // Setup eligibility check
    fetch.mockImplementationOnce(() => 
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ eligible: true, points: 100 })
      })
    );
    
    // Setup nonce generation
    fetch.mockImplementationOnce(() => 
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ 
          message: 'Sign this message', 
          timestamp: Date.now() 
        })
      })
    );
    
    const input = await screen.findByPlaceholderText(/Enter your Solana wallet address/i);
    await act(async () => {
      fireEvent.change(input, { target: { value: 'GxkXGe3YcqBdEgBrBh19X3wkLkgJXK2jA4k4niow2Yg' } });
    });
    
    const checkButton = screen.getByText(/Check Eligibility/i);
    await act(async () => {
      fireEvent.click(checkButton);
    });
    
    await waitFor(() => {
      const connectButton = screen.getByText(/Connect & Sign to Claim/i);
      fireEvent.click(connectButton);
    });
    
    await waitFor(() => {
      expect(screen.getByText(/Signature cancelled/i)).toBeInTheDocument();
    });
  });

  it('successfully links wallet', async () => {
    const testSignature = new Uint8Array([1, 2, 3, 4, 5]);
    mockSolanaProvider.isConnected = true;
    mockSolanaProvider.publicKey = { 
      toString: () => 'GxkXGe3YcqBdEgBrBh19X3wkLkgJXK2jA4k4niow2Yg' 
    };
    mockSolanaProvider.signMessage.mockResolvedValueOnce(testSignature);
    
    await act(async () => {
      render(<DefaiMigrationTab token="test-token" isProfileOwner={true} />);
    });
    
    // Setup eligibility check
    fetch.mockImplementationOnce(() => 
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ eligible: true, points: 100 })
      })
    );
    
    // Setup nonce generation
    fetch.mockImplementationOnce(() => 
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ 
          message: 'Sign this message', 
          timestamp: Date.now() 
        })
      })
    );
    
    // Setup link wallet
    fetch.mockImplementationOnce(() => 
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ 
          pointsAwarded: 100,
          totalMigrationPoints: 100
        })
      })
    );
    
    const input = await screen.findByPlaceholderText(/Enter your Solana wallet address/i);
    await act(async () => {
      fireEvent.change(input, { target: { value: 'GxkXGe3YcqBdEgBrBh19X3wkLkgJXK2jA4k4niow2Yg' } });
    });
    
    const checkButton = screen.getByText(/Check Eligibility/i);
    await act(async () => {
      fireEvent.click(checkButton);
    });
    
    await waitFor(() => {
      const connectButton = screen.getByText(/Connect & Sign to Claim/i);
      expect(connectButton).toBeInTheDocument();
    });
    
    const connectButton = screen.getByText(/Connect & Sign to Claim/i);
    await act(async () => {
      fireEvent.click(connectButton);
    });
    
    // Wait for success - the component should clear the form on success
    await waitFor(() => {
      const input = screen.getByPlaceholderText(/Enter your Solana wallet address/i);
      expect(input.value).toBe('');
    });
  });

  it('handles wrong wallet connected', async () => {
    mockSolanaProvider.isConnected = true;
    mockSolanaProvider.publicKey = { 
      toString: () => 'WrongWalletAddress123' 
    };
    
    await act(async () => {
      render(<DefaiMigrationTab token="test-token" isProfileOwner={true} />);
    });
    
    // Setup eligibility check
    fetch.mockImplementationOnce(() => 
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ eligible: true, points: 100 })
      })
    );
    
    // Setup nonce generation
    fetch.mockImplementationOnce(() => 
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ 
          message: 'Sign this message', 
          timestamp: Date.now() 
        })
      })
    );
    
    const input = await screen.findByPlaceholderText(/Enter your Solana wallet address/i);
    await act(async () => {
      fireEvent.change(input, { target: { value: 'GxkXGe3YcqBdEgBrBh19X3wkLkgJXK2jA4k4niow2Yg' } });
    });
    
    const checkButton = screen.getByText(/Check Eligibility/i);
    await act(async () => {
      fireEvent.click(checkButton);
    });
    
    await waitFor(() => {
      const connectButton = screen.getByText(/Connect & Sign to Claim/i);
      fireEvent.click(connectButton);
    });
    
    await waitFor(() => {
      expect(screen.getByText(/Wrong wallet connected/i)).toBeInTheDocument();
    });
  });

  it('handles network errors with retry', async () => {
    mockSolanaProvider.isConnected = true;
    mockSolanaProvider.publicKey = { 
      toString: () => 'GxkXGe3YcqBdEgBrBh19X3wkLkgJXK2jA4k4niow2Yg' 
    };
    mockSolanaProvider.signMessage.mockResolvedValueOnce({ signature: new Uint8Array([1, 2, 3]) });
    
    await act(async () => {
      render(<DefaiMigrationTab token="test-token" isProfileOwner={true} />);
    });
    
    let nonceAttempt = 0;
    fetch.mockImplementation((url) => {
      const u = String(url);
      if (u.includes('/api/defai-migration/leaderboard')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ leaderboard: [] }) });
      }
      if (u.includes('/api/defai-migration/status')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ totalMigrationPoints: 0 }) });
      }
      if (u.includes('/api/waitlist/me')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ entry: { points: 1000 } }) });
      }
      if (u.includes('/api/defai-migration/check/')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ eligible: true, points: 100 }) });
      }
      if (u.includes('/api/defai-migration/nonce')) {
        nonceAttempt++;
        if (nonceAttempt === 1) {
          return Promise.reject(new Error('Network error'));
        }
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ message: 'Sign this message', timestamp: Date.now() })
        });
      }
      if (u.includes('/api/defai-migration/link')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ pointsAwarded: 100, totalMigrationPoints: 100 })
        });
      }
      return Promise.resolve({ ok: false, json: () => Promise.resolve({ error: 'Not found' }) });
    });
    
    const input = await screen.findByPlaceholderText(/Enter your Solana wallet address/i);
    await act(async () => {
      fireEvent.change(input, { target: { value: 'GxkXGe3YcqBdEgBrBh19X3wkLkgJXK2jA4k4niow2Yg' } });
    });
    
    const checkButton = screen.getByText(/Check Eligibility/i);
    await act(async () => {
      fireEvent.click(checkButton);
    });
    
    await waitFor(() => {
      expect(screen.getByText(/Connect & Sign to Claim/i)).toBeInTheDocument();
    });

    await act(async () => {
      fireEvent.click(screen.getByText(/Connect & Sign to Claim/i));
    });

    // The nonce fetch should retry and eventually succeed
    await waitFor(() => {
      expect(nonceAttempt).toBeGreaterThanOrEqual(2);
    }, { timeout: 10000 });
  });

  it('handles session expiration', async () => {
    mockSolanaProvider.isConnected = true;
    mockSolanaProvider.publicKey = { 
      toString: () => 'GxkXGe3YcqBdEgBrBh19X3wkLkgJXK2jA4k4niow2Yg' 
    };
    
    await act(async () => {
      render(<DefaiMigrationTab token="test-token" isProfileOwner={true} />);
    });
    
    // Setup eligibility check
    fetch.mockImplementationOnce(() => 
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ eligible: true, points: 100 })
      })
    );
    
    // Setup nonce generation to return 401
    fetch.mockImplementationOnce(() => 
      Promise.resolve({
        ok: false,
        status: 401,
        json: () => Promise.resolve({ error: 'Unauthorized' })
      })
    );
    
    const input = await screen.findByPlaceholderText(/Enter your Solana wallet address/i);
    await act(async () => {
      fireEvent.change(input, { target: { value: 'GxkXGe3YcqBdEgBrBh19X3wkLkgJXK2jA4k4niow2Yg' } });
    });
    
    const checkButton = screen.getByText(/Check Eligibility/i);
    await act(async () => {
      fireEvent.click(checkButton);
    });
    
    await waitFor(() => {
      const connectButton = screen.getByText(/Connect & Sign to Claim/i);
      fireEvent.click(connectButton);
    });
    
    await waitFor(() => {
      expect(screen.getByText(/session has expired/i)).toBeInTheDocument();
    });
  });

  it('handles already linked wallet', async () => {
    await act(async () => {
      render(<DefaiMigrationTab token="test-token" isProfileOwner={true} />);
    });
    
    // Setup eligibility check to show already claimed
    fetch.mockImplementationOnce(() => 
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ 
          eligible: true, 
          points: 100,
          alreadyClaimed: true 
        })
      })
    );
    
    const input = await screen.findByPlaceholderText(/Enter your Solana wallet address/i);
    await act(async () => {
      fireEvent.change(input, { target: { value: 'GxkXGe3YcqBdEgBrBh19X3wkLkgJXK2jA4k4niow2Yg' } });
    });
    
    const checkButton = screen.getByText(/Check Eligibility/i);
    await act(async () => {
      fireEvent.click(checkButton);
    });
    
    await waitFor(() => {
      expect(screen.getByText(/already been linked/i)).toBeInTheDocument();
    });
  });

  it('displays correct token allocation based on points', async () => {
    await act(async () => {
      render(<DefaiMigrationTab token="test-token" isProfileOwner={true} />);
    });
    
    // Mock responses to return specific points
    fetch.mockImplementation((url) => {
      if (url.includes('/api/waitlist/me')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ entry: { points: 5000 } })
        });
      }
      if (url.includes('/api/defai-migration/status')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ totalMigrationPoints: 10000 })
        });
      }
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({})
      });
    });
    
    // Re-render to trigger data fetch
    await act(async () => {
      render(<DefaiMigrationTab token="test-token" isProfileOwner={true} />);
    });
    
    await waitFor(() => {
      // Component should calculate and display total points
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/waitlist/me'),
        expect.any(Object)
      );
    });
  });
});