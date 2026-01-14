# Agent Guidelines for AI Translator v2

This document provides comprehensive guidelines for AI agents working on this React + Python FastAPI codebase.

## Build, Lint, and Test Commands

### Frontend (React + Vite)
```bash
# Start development server
npm run dev

# Build for production
npm run build

# Run linter
npm run lint

# Preview production build
npm run preview

# Run all checks (lint + build)
npm run lint && npm run build
```

### Backend (Python FastAPI)
```bash
# Start TTS server (runs on port 8001)
python tts_server.py

# Or with uvicorn directly
uvicorn api.index:app --reload --host 0.0.0.0 --port 8001
```

### Testing
```bash
# Run single test file
npm run test src/utils/chunking.test.js

# Run all tests
npm run test

# Run tests in watch mode
npm run test:watch
```

## Code Style Guidelines

### React/JSX Patterns
- Use functional components with hooks
- Prefer arrow functions for component definitions
- Use destructuring for props and state
- Follow hooks rules: no conditional hooks, proper dependency arrays
- Use `useCallback` for event handlers passed to child components
- Prefer controlled components over uncontrolled

### Naming Conventions
- **Components**: PascalCase (e.g., `LanguageSelector`, `AudioVisualizer`)
- **Functions/Variables**: camelCase (e.g., `translateText`, `isLoading`)
- **Constants**: UPPER_SNAKE_CASE (e.g., `LANGUAGES`, `VOICE_MAPPING`)
- **Files**: PascalCase for components, camelCase for utilities
- **CSS Classes**: kebab-case with BEM-like modifiers (e.g., `lang-dropdown`, `lang-option--selected`)

### JavaScript/TypeScript Style
- **Quotes**: Single quotes for strings, double quotes for JSX attributes
- **Semicolons**: Omit semicolons except where required for clarity
- **Indentation**: 2 spaces (configured in ESLint)
- **Line Length**: Break long lines for readability (aim for <100 chars)
- **Template Literals**: Use for string interpolation
- **Object/Array Literals**: Use trailing commas
- **Imports**: Group by type - React, third-party libraries, local components, utilities

### Import Organization
```javascript
// React imports first
import React, { useState, useEffect } from 'react';

// Third-party libraries
import { ChevronDown, Mic } from 'lucide-react';

// Local components
import Header from './components/Header';
import SettingsModal from './components/SettingsModal';

// Constants and utilities
import { LANGUAGES } from './constants/languages';
```

### State Management
- Use `useState` for local component state
- Prefer functional state updates: `setState(prev => prev + 1)`
- Use `useRef` for mutable values that don't trigger re-renders
- Store persistent data in localStorage with proper serialization
- Use `useEffect` for side effects with proper cleanup

### Event Handling
- Use arrow functions or `useCallback` for event handlers
- Prevent default behavior explicitly: `e.preventDefault()`
- Stop propagation when needed: `e.stopPropagation()`
- Handle async operations properly in event handlers

### Error Handling
- Use try/catch for async operations
- Provide user feedback for errors (toast notifications)
- Log errors appropriately (not to console in production)
- Handle network errors gracefully with fallbacks
- Use proper HTTP status codes in API responses

### Accessibility
- Include `aria-label` and `title` attributes for icon buttons
- Use semantic HTML elements
- Ensure keyboard navigation works
- Provide alt text for images
- Test with screen readers

### Python Backend Style
- **Naming**: snake_case for variables, functions, and files
- **Async/Await**: Use for I/O operations (FastAPI, edge-tts)
- **Type Hints**: Add type hints for function parameters and return values
- **Error Handling**: Use try/except with specific exception types
- **Logging**: Use Python's logging module instead of print statements
- **Constants**: UPPER_SNAKE_CASE for module-level constants

### API Design
- Use RESTful endpoints with clear naming
- Validate input parameters with FastAPI's Query/Path validators
- Return appropriate HTTP status codes
- Include CORS middleware for cross-origin requests
- Handle edge cases and provide meaningful error messages

## Development Workflow

### Git Workflow
- Use descriptive commit messages following conventional commits
- Example: `feat: add language auto-detection`, `fix: handle network timeouts`
- Squash fixup commits before merging
- Write commit messages in imperative mood

### Code Review Guidelines
- Ensure ESLint passes without warnings
- Test functionality manually
- Check for proper error handling
- Verify accessibility compliance
- Review state management logic
- Confirm API responses are properly typed

### Performance Considerations
- Debounce API calls (600ms for translation)
- Use Web Workers for background translation processing
- Provide real-time progress updates for long text translations
- Cache TTS audio blobs to avoid redundant requests
- Use `React.memo` for expensive components
- Optimize re-renders with proper dependency arrays
- Lazy load components when appropriate

### Security Best Practices
- Never commit secrets or API keys
- Validate and sanitize user inputs
- Use HTTPS for all external API calls
- Implement proper CORS policies
- Handle sensitive data appropriately (no logging of user text)

### Testing Guidelines
- Write unit tests for utility functions
- Test component rendering and interactions
- Mock API calls in tests
- Test error states and edge cases
- Aim for >80% code coverage
- Use descriptive test names

### Deployment
- Frontend deploys to Vercel with proper rewrites
- Backend runs as serverless function on Vercel
- Environment variables for different deployment stages
- Monitor API usage and performance
- Use proper error tracking in production

## Project-Specific Patterns

### Translation Flow
- Debounce user input (600ms) before API calls
- Handle auto-detection with visual feedback
- Cache translations in localStorage for history
- Support file upload (.txt files) via drag/drop
- **Long Text Handling**: MyMemory API has a 500 character limit per request. The system uses intelligent text chunking to split long texts at paragraph boundaries (\n\n), then sentence boundaries (. ), then line breaks (\n), then word boundaries (space), and finally force-splits at 4000 character chunks. Each chunk is translated separately and results are combined. This preserves natural language flow while handling texts of any length.

### TTS Integration
- Pre-fetch audio for better UX
- Fallback to browser speech synthesis if API fails
- Support multiple neural voices per language
- Handle audio playback with proper cleanup

### State Persistence
- Use localStorage for user preferences (theme, voice settings)
- Persist translation history (max 50 items)
- Maintain favorites list across sessions
- Sync settings between components

### UI Patterns
- Use toast notifications for user feedback
- Implement loading states with spinners
- Support both light and dark themes
- Responsive design with mobile considerations

### File Structure
```
src/
├── components/     # React components
├── constants/      # App constants and data
├── workers/        # Web Workers for background processing
│   ├── translation.worker.js    # Translation worker
│   └── translationWorker.js     # Worker manager class
├── utils/          # Utility functions
└── main.jsx        # App entry point

api/                # Backend API routes
├── index.py        # Main API handler

public/             # Static files
```

### Web Worker Architecture
- Translation Worker runs in a separate thread to keep UI responsive
- Handles chunked translation with progress updates
- Provides real-time progress feedback to users
- Can be aborted mid-translation for better UX
- Worker files use ES modules for modern JavaScript support</content>
<parameter name="filePath">C:\Users\Admin\Documents\ai-translator-v2\AGENTS.md