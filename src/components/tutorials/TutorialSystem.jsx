import React from 'react';
import TutorialProvider, { useTutorial } from './TutorialProvider';
import TutorialEngine from './TutorialEngine';
import TutorialOverlay from './TutorialOverlay';
import TutorialControls from './TutorialControls';

/**
 * TutorialSystem - Main component that provides comprehensive tutorial functionality
 * 
 * This component wraps the application with tutorial capabilities, including:
 * - Global tutorial state management
 * - Interactive overlays and highlighting
 * - Voice narration and step-by-step guidance
 * - Progress tracking and user preferences
 * 
 * Usage:
 * 1. Wrap your app with <TutorialSystem>
 * 2. Use useTutorial() hook in components to trigger tutorials
 * 3. Add CSS classes to elements for targeting (e.g., 'dashboard-new-plan-button')
 */
export default function TutorialSystem({ children }) {
  return (
    <TutorialProvider>
      {children}
      <TutorialEngine />
      <TutorialOverlay />
      <TutorialControls />
    </TutorialProvider>
  );
}

/**
 * TutorialTrigger - Helper component to add tutorial triggers to any element
 * 
 * Usage:
 * <TutorialTrigger tutorialType="contract-builder" step={0}>
 *   <button>Click me to start tutorial</button>
 * </TutorialTrigger>
 */
export function TutorialTrigger({ 
  children, 
  tutorialType, 
  step = 0, 
  className = '',
  style = {},
  ...props 
}) {
  const { startTutorial } = useTutorial();
  
  const handleClick = (e) => {
    // Call original onClick if provided
    if (props.onClick) {
      props.onClick(e);
    }
    
    // Start tutorial
    startTutorial(tutorialType, step);
  };

  return React.cloneElement(children, {
    ...props,
    className: `${children.props.className || ''} ${className}`.trim(),
    style: { ...children.props.style, ...style },
    onClick: handleClick
  });
}

/**
 * withTutorial - HOC to add tutorial capabilities to any component
 * 
 * Usage:
 * const MyComponentWithTutorial = withTutorial(MyComponent);
 */
export function withTutorial(Component) {
  return function WithTutorialComponent(props) {
    const tutorialProps = useTutorial();
    return <Component {...props} tutorial={tutorialProps} />;
  };
}

// Re-export tutorial hook and types for convenience
export { useTutorial, TUTORIAL_TYPES } from './TutorialProvider';