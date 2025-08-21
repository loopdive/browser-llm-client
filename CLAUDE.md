# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a browser-based LLM client library that provides a unified interface for both local LLM models (via WebLLM and Transformers.js) and remote API access to Claude. The library is designed to be integrated with an HTML editor component located at `/components/editor/html-editor/HTMLEditor.ts`.

## Architecture

The codebase follows a modular architecture with two main LLM implementations:

1. **Remote API Client** (`src/api/claude.ts`): Connects to Claude API via a backend proxy at `/api/claude`
2. **Local LLM Clients**:
   - `src/local/web-llm.ts`: WebLLM implementation using MLC models
   - `src/local/transformer-js.ts`: ONNX-based models via Transformers.js

The main entry point (`src/index.ts`) exports a `loadLLM()` function that:
- Attaches an LLM instance to an HTMLEditor
- Sets up event listeners for AI-assisted features
- Supports both streaming and non-streaming responses
- Handles keyboard shortcuts (Ctrl/Cmd + Shift + A)

## Key Implementation Details

- The `localLLM` flag in `src/index.ts:3` controls whether local or remote LLM is used
- All LLM classes implement `checkHealth()`, `chat()`, and `chatJSON()` methods
- WebLLM provides loading progress events for UI feedback
- The Claude client expects a backend proxy server at `/api/claude` with `/health`, `/messages`, and `/stream` endpoints
- Models are configured in `src/local/web-llm/models.json` for WebLLM

## Development Commands

- `npm run dev`: Start development server with Vite
- `npm run build`: Build the library for production
- `npm run typecheck`: Type-check TypeScript files without emitting
- `npm run lint`: Check code formatting with Prettier
- `npm run format`: Auto-format code with Prettier

## Testing

HTML test files are provided for manual testing:
- `src/api/claude.test.html`: Interactive chat interface for Claude API
- `src/local/transformer-js.test.html`: Test page for local ONNX models

## Dependencies

- **@anthropic-ai/sdk**: Official Anthropic SDK for Claude API integration
- **Build tools**: Vite, TypeScript, Prettier
- **Package manager**: pnpm v10.11.0