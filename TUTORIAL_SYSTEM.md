# HEIR Tutorial System

## Overview
A comprehensive, interactive tutorial system that provides guided tours for every major feature in the HEIR platform. The system includes voice narration, visual highlighting, step-by-step guidance, and progress tracking.

## Features
- **Interactive Highlighting**: Elements are highlighted with spotlight effects
- **Voice Narration**: AI-generated speech or browser TTS for each step
- **3D Avatar Guide**: Rotating HEIR cube with visual effects
- **Progress Tracking**: Tutorial completion status persisted locally
- **Adaptive Tutorials**: Different tutorials for different features
- **Mobile Responsive**: Works on all device sizes
- **Keyboard Controls**: Arrow keys, space, and escape for navigation

## Architecture

### Core Components
- `TutorialProvider.jsx` - Global state management and tutorial context
- `TutorialEngine.jsx` - Core logic for executing tutorial steps
- `TutorialOverlay.jsx` - Visual highlighting and spotlight effects
- `TutorialControls.jsx` - Navigation controls and progress display
- `TutorialSystem.jsx` - Main wrapper that combines all components

### Tutorial Scripts
Located in `src/components/tutorials/tutorials/`:
- `DashboardTutorial.js` - Main dashboard overview
- `ContractBuilderTutorial.js` - Complete contract creation process
- `WalletConnectionTutorial.js` - Wallet setup and connection
- `AssetInputTutorial.js` - Digital asset management
- `BeneficiaryTutorial.js` - Beneficiary setup and management
- `InheritanceTutorial.js` - Legal frameworks and rules
- `DeadMansSwitchTutorial.js` - Activation triggers
- `ContractReviewTutorial.js` - Final review and deployment
- `MemoirTutorial.js` - Digital memoir creation
- `DraftsTutorial.js` - Draft management
- `RecoveryTutorial.js` - Account recovery setup
- `SecurityTutorial.js` - Security features and settings

## Usage

### 1. Integration Setup
The tutorial system is integrated at the app level in `App.jsx`:
```jsx
import TutorialSystem from './components/tutorials/TutorialSystem';

function App() {
  return (
    <TutorialSystem>
      {/* Your app content */}
    </TutorialSystem>
  );
}
```

### 2. Using Tutorials in Components
```jsx
import { useTutorial, TUTORIAL_TYPES } from '../components/tutorials/TutorialSystem';

function MyComponent() {
  const { startTutorial, isTutorialCompleted } = useTutorial();
  
  const handleHelpClick = () => {
    startTutorial(TUTORIAL_TYPES.CONTRACT_BUILDER);
  };
  
  return (
    <button onClick={handleHelpClick}>
      Get Help
    </button>
  );
}
```

### 3. Adding CSS Classes for Targeting
Add CSS classes to elements you want to highlight in tutorials:
```jsx
<button className="dashboard-new-plan-button">
  New Plan
</button>

<section className="dashboard-quick-actions">
  {/* Quick actions content */}
</section>
```

### 4. Tutorial Triggers
Tutorials can be triggered:
- **Manually**: Via help buttons or menu items
- **Automatically**: For new users or when accessing features for the first time
- **Contextually**: When users seem stuck or need guidance

## Tutorial Script Structure
Each tutorial script is a JavaScript object with the following structure:

```javascript
export default {
  id: 'tutorial-name',
  name: 'Human Readable Name',
  description: 'Brief description of what this tutorial covers',
  defaultDuration: 8000, // Default time per step in milliseconds
  steps: [
    {
      id: 'step-id',
      text: 'Voice narration text for this step',
      duration: 10000, // Time for this specific step
      target: '.css-selector-for-element', // Element to highlight
      action: 'highlight' | 'pulse', // Visual effect type
      tooltip: 'Optional tooltip text',
      tooltipPosition: { top: 100, left: 200 }, // Custom position
      scrollIntoView: true, // Whether to scroll to element
      preAction: async () => {}, // Function to run before step
      postAction: async () => {} // Function to run after step
    }
    // ... more steps
  ]
};
```

## API Reference

### useTutorial Hook
```javascript
const {
  // State
  activeTutorial,       // Currently active tutorial ID
  currentStep,          // Current step index
  isOverlayVisible,     // Whether tutorial overlay is shown
  isVoiceEnabled,       // Whether voice narration is enabled
  isMuted,             // Whether audio is muted
  
  // Actions
  startTutorial,        // Start a specific tutorial
  nextStep,            // Move to next step
  previousStep,        // Move to previous step
  completeTutorial,    // Mark tutorial as completed
  skipTutorial,        // Skip current tutorial
  endTutorial,         // End current tutorial
  
  // Helpers
  getTutorialStatus,   // Get completion status of a tutorial
  isTutorialCompleted, // Check if tutorial is completed
  resetTutorial,       // Reset specific tutorial
  resetAllTutorials,   // Reset all tutorials
  
  // Settings
  toggleVoice,         // Enable/disable voice narration
  toggleMute,          // Mute/unmute audio
} = useTutorial();
```

### Tutorial Types
```javascript
TUTORIAL_TYPES = {
  DASHBOARD: 'dashboard',
  CONTRACT_BUILDER: 'contract-builder',
  WALLET_CONNECTION: 'wallet-connection',
  ASSET_INPUT: 'asset-input',
  BENEFICIARY_MANAGEMENT: 'beneficiary-management',
  INHERITANCE_TEMPLATE: 'inheritance-template',
  DEAD_MANS_SWITCH: 'dead-mans-switch',
  CONTRACT_REVIEW: 'contract-review',
  MEMOIR: 'memoir',
  DRAFTS: 'drafts',
  RECOVERY: 'recovery',
  SECURITY: 'security',
  // ... more types
}
```

## Voice Integration
The system supports multiple voice options:
1. **ElevenLabs API** (premium) - High-quality AI voices
2. **Browser TTS** (fallback) - Built-in speech synthesis
3. **Mute option** - Visual-only tutorials

### Environment Variables
```bash
VITE_ELEVENLABS_API_KEY=your_api_key
VITE_ELEVENLABS_VOICE_ID=rachel
```

## Data Persistence
Tutorial progress is automatically saved to localStorage:
- Tutorial completion status
- Voice preferences
- Tutorial history
- User settings

## Styling
The system includes comprehensive CSS for:
- Spotlight effects with box-shadow overlays
- Smooth transitions and animations
- Mobile-responsive controls
- Theme-aware colors using CSS variables

## Performance Considerations
- Tutorials are loaded lazily
- Voice files are cached for repeated use
- Minimal DOM manipulation during highlighting
- Efficient cleanup of event listeners and timers

## Accessibility
- Keyboard navigation support
- Screen reader compatible
- High contrast highlighting
- Optional audio descriptions

## Future Enhancements
- Multi-language support
- Custom avatar uploads
- Tutorial branching based on user choices
- Analytics and completion tracking
- Integration with help documentation
- Video tutorials alongside voice narration

## Testing
Use the `TutorialTest.jsx` component to test tutorial functionality:
```jsx
import TutorialTest from './components/tutorials/TutorialTest';

// Add to any page for testing
<TutorialTest />
```

This comprehensive tutorial system ensures that every feature in HEIR has proper guidance, making the platform accessible to users of all technical levels while maintaining a professional and engaging experience.