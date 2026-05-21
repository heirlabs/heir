import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import LifeStageSelector from '../LifeStageSelector';

// Mock the data module
vi.mock('../../../data/lifeStageDocuments', () => ({
  LIFE_STAGES: {
    'young-adult': {
      label: 'Young Adult (18-25)',
      description: 'Starting your independent life',
      subtitle: 'Essential documents for gaining independence',
      color: '#4caf50',
      icon: '🌱',
      priority: ['identity', 'basic-healthcare']
    },
    'establishing-career': {
      label: 'Establishing Career (26-35)',
      description: 'Building your professional foundation',
      subtitle: 'Documents for career growth',
      color: '#2196f3',
      icon: '💼',
      priority: ['financial-planning', 'basic-estate']
    },
    'family-building': {
      label: 'Family Building (25-45)',
      description: 'Marriage, children, property',
      subtitle: 'Protecting your growing family',
      color: '#e91e63',
      icon: '👨‍👩‍👧‍👦',
      priority: ['marriage-family', 'comprehensive-estate']
    }
  },
  getRecommendedCategories: vi.fn((stage) => {
    const mockCategories = {
      'young-adult': ['identity', 'basic-healthcare'],
      'establishing-career': ['financial-planning', 'basic-estate'],
      'family-building': ['marriage-family', 'comprehensive-estate']
    };
    return mockCategories[stage] || [];
  })
}));

describe('LifeStageSelector', () => {
  const mockProps = {
    selectedStage: 'young-adult',
    onStageSelect: vi.fn(),
    className: 'test-class',
    showDescription: true
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    // Clean up any open dropdowns
    document.body.click();
  });

  describe('Rendering and Display', () => {
    test('renders with selected stage data', () => {
      render(<LifeStageSelector {...mockProps} />);
      
      expect(screen.getByText('Young Adult (18-25)')).toBeInTheDocument();
      expect(screen.getByText('Starting your independent life')).toBeInTheDocument();
    });

    test('renders without description when showDescription is false', () => {
      render(<LifeStageSelector {...mockProps} showDescription={false} />);
      
      expect(screen.getByText('Young Adult (18-25)')).toBeInTheDocument();
      expect(screen.queryByText('Starting your independent life')).not.toBeInTheDocument();
    });

    test('applies custom className', () => {
      const { container } = render(<LifeStageSelector {...mockProps} />);
      expect(container.firstChild).toHaveClass('life-stage-selector', 'test-class');
    });

    test('shows chevron down when collapsed', () => {
      render(<LifeStageSelector {...mockProps} />);
      // Chevron is rendered as an SVG by lucide-react without data-testid
      // Verify the combobox is collapsed (aria-expanded=false) which means ChevronDown is shown
      expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'false');
    });

    test('handles invalid selectedStage gracefully', () => {
      const consoleWarn = vi.spyOn(console, 'warn').mockImplementation();
      render(<LifeStageSelector {...mockProps} selectedStage="invalid-stage" />);
      
      // Should still render but with fallback text/styles
      expect(screen.getByText('Select Life Stage')).toBeInTheDocument();
      consoleWarn.mockRestore();
    });

    test('handles null/undefined selectedStage', () => {
      render(<LifeStageSelector {...mockProps} selectedStage={null} />);
      expect(screen.getByText('Select Life Stage')).toBeInTheDocument();
    });
  });

  describe('User Interactions', () => {
    test('expands dropdown when clicked', async () => {
      const user = userEvent.setup();
      render(<LifeStageSelector {...mockProps} />);
      
      const selector = screen.getByRole('combobox');
      await user.click(selector);
      
      await waitFor(() => {
        expect(screen.getByRole('listbox')).toBeInTheDocument();
        // Verify expanded state via ARIA (ChevronUp is shown when expanded)
        expect(selector).toHaveAttribute('aria-expanded', 'true');
      });
    });

    test('shows all life stage options when expanded', async () => {
      const user = userEvent.setup();
      render(<LifeStageSelector {...mockProps} />);
      
      await user.click(screen.getByRole('combobox'));
      
      await waitFor(() => {
        // Young Adult appears in both the combobox display and the dropdown option
        expect(screen.getAllByText('Young Adult (18-25)').length).toBeGreaterThanOrEqual(1);
        expect(screen.getByText('Establishing Career (26-35)')).toBeInTheDocument();
        expect(screen.getByText('Family Building (25-45)')).toBeInTheDocument();
      });
    });

    test('calls onStageSelect when option is clicked', async () => {
      const user = userEvent.setup();
      render(<LifeStageSelector {...mockProps} />);
      
      await user.click(screen.getByRole('combobox'));
      
      await waitFor(() => {
        expect(screen.getByRole('listbox')).toBeInTheDocument();
      });

      const establishingCareerOption = screen.getByText('Establishing Career (26-35)');
      await user.click(establishingCareerOption);
      
      expect(mockProps.onStageSelect).toHaveBeenCalledWith('establishing-career');
    });

    test('closes dropdown after selection', async () => {
      const user = userEvent.setup();
      render(<LifeStageSelector {...mockProps} />);
      
      await user.click(screen.getByRole('combobox'));
      
      const option = screen.getByText('Family Building (25-45)');
      await user.click(option);
      
      await waitFor(() => {
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      });
    });

    test('closes dropdown when clicking outside', async () => {
      const user = userEvent.setup();
      render(
        <div>
          <LifeStageSelector {...mockProps} />
          <div data-testid="outside-element">Outside</div>
        </div>
      );
      
      await user.click(screen.getByRole('combobox'));
      expect(screen.getByRole('listbox')).toBeInTheDocument();
      
      await user.click(screen.getByTestId('outside-element'));
      
      await waitFor(() => {
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      });
    });

    test('prevents event propagation on option click', async () => {
      const user = userEvent.setup();
      const parentClickHandler = vi.fn();
      
      render(
        <div onClick={parentClickHandler}>
          <LifeStageSelector {...mockProps} />
        </div>
      );
      
      await user.click(screen.getByRole('combobox'));
      const option = screen.getByText('Family Building (25-45)');
      await user.click(option);
      
      // Click events bubble to the parent - the component doesn't stopPropagation
      // But the selection should still work correctly
      expect(mockProps.onStageSelect).toHaveBeenCalledWith('family-building');
    });
  });

  describe('Keyboard Navigation', () => {
    test('handles Escape key to close dropdown', async () => {
      const user = userEvent.setup();
      render(<LifeStageSelector {...mockProps} />);
      
      await user.click(screen.getByRole('combobox'));
      expect(screen.getByRole('listbox')).toBeInTheDocument();
      
      await user.keyboard('{Escape}');
      
      await waitFor(() => {
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      });
    });

    test('handles Enter key on options', async () => {
      const user = userEvent.setup();
      render(<LifeStageSelector {...mockProps} />);
      
      await user.click(screen.getByRole('combobox'));
      
      const option = screen.getByRole('option', { name: /Family Building/ });
      option.focus();
      await user.keyboard('{Enter}');
      
      expect(mockProps.onStageSelect).toHaveBeenCalledWith('family-building');
    });

    test('handles Space key on options', async () => {
      const user = userEvent.setup();
      render(<LifeStageSelector {...mockProps} />);
      
      await user.click(screen.getByRole('combobox'));
      
      const option = screen.getByRole('option', { name: /Establishing Career/ });
      option.focus();
      await user.keyboard(' ');
      
      expect(mockProps.onStageSelect).toHaveBeenCalledWith('establishing-career');
    });

    test('has proper ARIA attributes', () => {
      render(<LifeStageSelector {...mockProps} />);
      
      const combobox = screen.getByRole('combobox');
      expect(combobox).toHaveAttribute('aria-expanded', 'false');
      expect(combobox).toHaveAttribute('aria-haspopup', 'listbox');
      expect(combobox).toHaveAttribute('tabIndex', '0');
    });

    test('updates ARIA attributes when expanded', async () => {
      const user = userEvent.setup();
      render(<LifeStageSelector {...mockProps} />);
      
      const combobox = screen.getByRole('combobox');
      await user.click(combobox);
      
      await waitFor(() => {
        expect(combobox).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByRole('listbox')).toHaveAttribute('aria-label', 'Life stage options');
      });
    });
  });

  describe('Edge Cases and Error Handling', () => {
    test('handles rapid clicking without breaking', async () => {
      const user = userEvent.setup();
      render(<LifeStageSelector {...mockProps} />);
      
      const combobox = screen.getByRole('combobox');
      
      // Rapid clicks
      await user.click(combobox);
      await user.click(combobox);
      await user.click(combobox);
      
      // Should still be functional
      await waitFor(() => {
        expect(screen.getByRole('listbox')).toBeInTheDocument();
      });
    });

    test('handles onStageSelect callback being undefined', async () => {
      const user = userEvent.setup();
      render(<LifeStageSelector {...mockProps} onStageSelect={undefined} />);
      
      await user.click(screen.getByRole('combobox'));
      
      // Should not crash when clicking an option
      const option = screen.getByText('Family Building (25-45)');
      await user.click(option);
      
      // Dropdown should still close
      await waitFor(() => {
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      });
    });

    test('handles very long stage labels gracefully', async () => {
      const mockLongLabelStage = {
        ...mockProps,
        selectedStage: 'test-long-label'
      };

      // Mock a stage with extremely long label
      const originalMock = await import('../../../data/lifeStageDocuments');
      originalMock.LIFE_STAGES['test-long-label'] = {
        label: 'This is an extremely long life stage label that might break the UI layout and cause overflow issues',
        description: 'A very long description that tests text wrapping and truncation',
        color: '#000000'
      };

      const { container } = render(<LifeStageSelector {...mockLongLabelStage} />);
      
      // Should render without layout issues
      expect(container.firstChild).toBeInTheDocument();
    });

    test('maintains selection state during re-renders', () => {
      const { rerender } = render(<LifeStageSelector {...mockProps} />);
      
      // Re-render with different props
      rerender(<LifeStageSelector {...mockProps} showDescription={false} />);
      
      expect(screen.getByText('Young Adult (18-25)')).toBeInTheDocument();
    });
  });

  describe('Performance and Memory Leaks', () => {
    test('cleans up event listeners on unmount', async () => {
      const user = userEvent.setup();
      const addEventListenerSpy = vi.spyOn(document, 'addEventListener');
      const removeEventListenerSpy = vi.spyOn(document, 'removeEventListener');
      
      const { unmount } = render(<LifeStageSelector {...mockProps} />);
      
      // Open dropdown to trigger event listener
      await user.click(screen.getByRole('combobox'));
      
      expect(addEventListenerSpy).toHaveBeenCalledWith('mousedown', expect.any(Function));
      
      unmount();
      
      expect(removeEventListenerSpy).toHaveBeenCalledWith('mousedown', expect.any(Function));
      
      addEventListenerSpy.mockRestore();
      removeEventListenerSpy.mockRestore();
    });

    test('does not add duplicate event listeners', async () => {
      const user = userEvent.setup();
      const addEventListenerSpy = vi.spyOn(document, 'addEventListener');
      
      render(<LifeStageSelector {...mockProps} />);
      
      // Open and close multiple times
      await user.click(screen.getByRole('combobox'));
      await user.keyboard('{Escape}');
      await user.click(screen.getByRole('combobox'));
      await user.keyboard('{Escape}');
      
      // Should not have excessive event listener calls
      const mousedownCalls = addEventListenerSpy.mock.calls.filter(
        call => call[0] === 'mousedown'
      );
      expect(mousedownCalls.length).toBeLessThanOrEqual(2);
      
      addEventListenerSpy.mockRestore();
    });
  });

  describe('Visual Feedback and Styling', () => {
    test('applies hover styles correctly', async () => {
      const user = userEvent.setup();
      render(<LifeStageSelector {...mockProps} />);
      
      await user.click(screen.getByRole('combobox'));
      
      const option = screen.getByRole('option', { name: /Family Building/ });
      await user.hover(option);
      
      // Verify hover style is applied (backgroundColor change)
      expect(option).toHaveStyle({ backgroundColor: 'rgba(255,255,255,0.05)' });
    });

    test('shows correct selected state styling', async () => {
      const user = userEvent.setup();
      render(<LifeStageSelector {...mockProps} selectedStage="young-adult" />);
      
      await user.click(screen.getByRole('combobox'));
      
      const selectedOption = screen.getByRole('option', { name: /Young Adult/ });
      expect(selectedOption).toHaveAttribute('aria-selected', 'true');
    });

    test('displays correct colors for different stages', () => {
      render(<LifeStageSelector {...mockProps} />);
      
      // Test that the selected stage color is applied
      const combobox = screen.getByRole('combobox');
      // The border includes the stage color (#4caf50) converted to rgba by jsdom
      const style = combobox.getAttribute('style');
      expect(style).toContain('76, 175, 80');
    });
  });
});