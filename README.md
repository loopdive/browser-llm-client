# @loopdive/browser-llm-client

A browser-based LLM client library that provides a unified interface for both local and remote language models. Run powerful AI models directly in your browser or connect to cloud APIs with a single, consistent API.

## Features

- 🌐 **Dual Mode Operation**: Seamlessly switch between local browser-based models and remote API access
- 🚀 **WebLLM Support**: Run optimized models directly in the browser using WebGPU acceleration
- 🤖 **Claude API Integration**: Connect to Anthropic's Claude models via proxy server
- 📡 **Streaming Support**: Real-time streaming responses for better user experience
- 🎯 **Unified Interface**: Consistent API across all model implementations
- 📊 **Loading Progress**: Visual feedback during model initialization
- ⌨️ **Keyboard Shortcuts**: Built-in AI assist with Ctrl/Cmd+Shift+A

## Installation

```bash
npm install @loopdive/browser-llm-client
```

Or with pnpm:

```bash
pnpm add @loopdive/browser-llm-client
```

## Quick Start

```typescript
import { loadLLM } from "@loopdive/browser-llm-client";

// Assuming you have an HTMLEditor element
const editor = document.querySelector("html-editor");

// Load and initialize the LLM
await loadLLM(editor);

// The editor now has AI capabilities attached
// Users can trigger AI assist with Ctrl/Cmd+Shift+A
```

## Configuration

### Local vs Remote Mode

Toggle between local and remote LLM by modifying the `localLLM` flag in `src/index.ts`:

```typescript
const localLLM = false; // false for Claude API, true for WebLLM
```

### Claude API Setup

For remote Claude API access, ensure your backend proxy server implements these endpoints:

- `/api/claude/health` - Health check endpoint
- `/api/claude/messages` - Send messages endpoint
- `/api/claude/stream` - Streaming messages endpoint

### WebLLM Models

Configure available local models in `src/local/web-llm/models.json`. Default model is Qwen2.5-Coder-0.5B for efficient browser performance.

## API Reference

### Core Methods

All LLM implementations provide these methods:

```typescript
interface LLMClient {
  // Check API/model availability
  checkHealth(): Promise<{ status: string; hasApiKey: boolean }>;

  // Simple chat completion
  chat(prompt: string, options?: ChatOptions): Promise<string>;

  // JSON-formatted response
  chatJSON(prompt: string): Promise<string>;
}
```

### Chat Options

```typescript
interface ChatOptions {
  model?: string; // Model identifier
  temperature?: number; // Creativity (0-1)
  maxTokens?: number; // Maximum response length
  system?: string; // System prompt
}
```

## Browser Requirements

### For WebLLM (Local Models)

- WebGPU support (Chrome 113+, Edge 113+)
- Sufficient GPU memory for model loading
- Modern JavaScript environment with ES modules

### For Claude API (Remote)

- Any modern browser with fetch API support
- Backend proxy server for API communication

## Development

### Setup

```bash
# Clone the repository
git clone https://github.com/loopdive/browser-llm-client.git

# Install dependencies
pnpm install

# Start development server
pnpm dev
```

### Available Scripts

- `pnpm dev` - Start development server
- `pnpm build` - Build for production
- `pnpm typecheck` - Run TypeScript type checking
- `pnpm lint` - Check code formatting
- `pnpm format` - Auto-format code

### Testing

Test pages are available for manual testing:

1. **Claude API Test**: Open `src/api/claude.test.html` in browser
2. **Local Model Test**: Open `src/local/transformer-js.test.html` in browser

## Architecture

```
src/
├── index.ts                 # Main entry point with loadLLM function
├── api/
│   └── claude.ts           # Claude API client implementation
└── local/
    ├── web-llm.ts          # WebLLM implementation
    ├── transformer-js.ts   # ONNX/Transformers.js implementation
    └── web-llm/
        └── models.json     # Model configurations
```

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

UNLICENSED - This is proprietary software.

## Support

For issues and questions, please open an issue on the [GitHub repository](https://github.com/loopdive/browser-llm-client/issues).
