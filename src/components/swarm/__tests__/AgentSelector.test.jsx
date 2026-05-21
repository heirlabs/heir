import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi } from 'vitest';
import AgentSelector from '../AgentSelector';

// Mock data
const mockAgents = [
  {
    id: 'lead_wealth_advisor',
    name: 'Senior Wealth Advisor',
    role: 'orchestrator',
    office: 'WM-LEAD',
    color: '#6366f1'
  },
  {
    id: 'estate_attorney',
    name: 'Estate Planning Attorney',
    role: 'specialist',
    office: 'LAW-ESTATE',
    color: '#7c2d12'
  }
];

describe('AgentSelector', () => {
  const mockOnAgentSelect = vi.fn();
  const mockOnLeadAgentSelect = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  // Happy path tests
  describe('Happy Path', () => {
    test('renders agent selector with available agents', () => {
      render(
        <AgentSelector
          availableAgents={mockAgents}
          selectedAgents={[]}
          onAgentSelect={mockOnAgentSelect}
          onLeadAgentSelect={mockOnLeadAgentSelect}
        />
      );

      expect(screen.getByText('Select Your AI Advisors')).toBeInTheDocument();
      expect(screen.getByText('Senior Wealth Advisor')).toBeInTheDocument();
      expect(screen.getByText('Estate Planning Attorney')).toBeInTheDocument();
    });

    test('allows agent selection and deselection', async () => {
      render(
        <AgentSelector
          availableAgents={mockAgents}
          selectedAgents={[]}
          onAgentSelect={mockOnAgentSelect}
          onLeadAgentSelect={mockOnLeadAgentSelect}
        />
      );

      const addButton = screen.getAllByText('+')[0];
      fireEvent.click(addButton);

      await waitFor(() => {
        expect(mockOnAgentSelect).toHaveBeenCalledWith([mockAgents[0]]);
      });
    });

    test('applies professional templates correctly', async () => {
      render(
        <AgentSelector
          availableAgents={mockAgents}
          selectedAgents={[]}
          onAgentSelect={mockOnAgentSelect}
          onLeadAgentSelect={mockOnLeadAgentSelect}
        />
      );

      const templateButton = screen.getByText('Estate Planning Essentials');
      fireEvent.click(templateButton);

      await waitFor(() => {
        expect(mockOnAgentSelect).toHaveBeenCalled();
      });
    });
  });

  // Edge cases and error handling
  describe('Edge Cases', () => {
    test('handles invalid prop types gracefully', () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      
      render(
        <AgentSelector
          availableAgents="invalid"
          selectedAgents={null}
          onAgentSelect={mockOnAgentSelect}
          onLeadAgentSelect={mockOnLeadAgentSelect}
        />
      );

      expect(screen.getByText('Error: Invalid agent data')).toBeInTheDocument();
      expect(consoleSpy).toHaveBeenCalledWith(
        'AgentSelector: Invalid prop types - agents must be arrays'
      );

      consoleSpy.mockRestore();
    });

    test('handles empty agent arrays', () => {
      render(
        <AgentSelector
          availableAgents={[]}
          selectedAgents={[]}
          onAgentSelect={mockOnAgentSelect}
          onLeadAgentSelect={mockOnLeadAgentSelect}
        />
      );

      expect(screen.getByText('Drag agents here to build your swarm')).toBeInTheDocument();
    });

    test('handles missing callback functions', () => {
      render(
        <AgentSelector
          availableAgents={mockAgents}
          selectedAgents={[]}
        />
      );

      // Should not crash when callbacks are undefined
      const addButton = screen.getAllByText('+')[0];
      expect(() => fireEvent.click(addButton)).not.toThrow();
    });

    test('validates lead agent is in selected agents', async () => {
      render(
        <AgentSelector
          availableAgents={mockAgents}
          selectedAgents={[mockAgents[0]]}
          leadAgent={mockAgents[1]} // Not in selected agents
          onAgentSelect={mockOnAgentSelect}
          onLeadAgentSelect={mockOnLeadAgentSelect}
        />
      );

      // Lead agent should be cleared if not in selected agents
      expect(screen.queryByText('Lead')).not.toBeInTheDocument();
    });
  });

  // Drag and drop functionality
  describe('Drag and Drop', () => {
    test('handles drag start and drop events', () => {
      render(
        <AgentSelector
          availableAgents={mockAgents}
          selectedAgents={[]}
          onAgentSelect={mockOnAgentSelect}
          onLeadAgentSelect={mockOnLeadAgentSelect}
        />
      );

      const agentName = screen.getByText('Senior Wealth Advisor');
      const agentCard = agentName.closest('[draggable="true"]'); // Agent card container
      expect(agentCard).toBeTruthy();
      
      // Test drag start
      fireEvent.dragStart(agentCard);
      expect(agentCard).toHaveAttribute('draggable', 'true');
    });

    test('handles drop zone interactions', () => {
      const { container } = render(
        <AgentSelector
          availableAgents={mockAgents}
          selectedAgents={[]}
          onAgentSelect={mockOnAgentSelect}
          onLeadAgentSelect={mockOnLeadAgentSelect}
        />
      );

      const dropZone = container.querySelector('[data-testid="drop-zone"]');
      if (dropZone) {
        fireEvent.dragOver(dropZone);
        fireEvent.drop(dropZone);
      }
    });
  });

  // Search and filtering
  describe('Search and Filtering', () => {
    test('filters agents by search term', async () => {
      render(
        <AgentSelector
          availableAgents={mockAgents}
          selectedAgents={[]}
          onAgentSelect={mockOnAgentSelect}
          onLeadAgentSelect={mockOnLeadAgentSelect}
        />
      );

      const searchInput = screen.getByPlaceholderText('Search agents...');
      fireEvent.change(searchInput, { target: { value: 'Wealth' } });

      await waitFor(() => {
        expect(screen.getByText('Senior Wealth Advisor')).toBeInTheDocument();
        expect(screen.queryByText('Estate Planning Attorney')).not.toBeInTheDocument();
      });
    });

    test('filters agents by category', async () => {
      render(
        <AgentSelector
          availableAgents={mockAgents}
          selectedAgents={[]}
          onAgentSelect={mockOnAgentSelect}
          onLeadAgentSelect={mockOnLeadAgentSelect}
        />
      );

      const categoryButton = screen.getByText(/Legal/);
      fireEvent.click(categoryButton);

      await waitFor(() => {
        expect(screen.queryByText('Senior Wealth Advisor')).not.toBeInTheDocument();
      });
    });
  });

  // Accessibility
  describe('Accessibility', () => {
    test('has proper ARIA labels', () => {
      render(
        <AgentSelector
          availableAgents={mockAgents}
          selectedAgents={[]}
          onAgentSelect={mockOnAgentSelect}
          onLeadAgentSelect={mockOnLeadAgentSelect}
        />
      );

      expect(screen.getByRole('searchbox')).toHaveAttribute('placeholder', 'Search agents...');
    });

    test('supports keyboard navigation', () => {
      render(
        <AgentSelector
          availableAgents={mockAgents}
          selectedAgents={[]}
          onAgentSelect={mockOnAgentSelect}
          onLeadAgentSelect={mockOnLeadAgentSelect}
        />
      );

      const addButton = screen.getAllByText('+')[0];
      fireEvent.keyDown(addButton, { key: 'Enter' });
      fireEvent.keyDown(addButton, { key: ' ' });
    });
  });
});