import type {
  Message,
  MessageStreamEvent,
} from "@anthropic-ai/sdk/resources/messages";

export interface ClaudeClientOptions {
  baseUrl?: string;
  apiKey?: string;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface ChatOptions {
  model?: string;
  system?: string;
  maxTokens?: number;
  temperature?: number;
}

export class ClaudeClient {
  private baseUrl: string;
  private headers: HeadersInit;

  constructor(options: ClaudeClientOptions = {}) {
    this.baseUrl = options.baseUrl || "/api/claude";
    this.headers = {
      "Content-Type": "application/json",
    };

    if (options.apiKey) {
      this.headers["Authorization"] = `Bearer ${options.apiKey}`;
    }
  }

  async checkHealth(): Promise<{ status: string; hasApiKey: boolean }> {
    const response = await fetch(`${this.baseUrl}/health`);
    if (!response.ok) {
      throw new Error(`Health check failed: ${response.statusText}`);
    }
    return response.json();
  }

  async sendMessage(
    messages: ChatMessage[],
    options: ChatOptions = {}
  ): Promise<Message> {
    const response = await fetch(`${this.baseUrl}/messages`, {
      method: "POST",
      headers: this.headers,
      body: JSON.stringify({
        messages,
        model: options.model || "claude-sonnet-4-20250514",
        system: options.system,
        max_tokens: options.maxTokens || 1024,
        temperature: options.temperature || 0,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "Failed to send message");
    }

    return response.json();
  }

  async *streamMessage(
    messages: ChatMessage[],
    options: ChatOptions = {}
  ): AsyncGenerator<MessageStreamEvent, void, unknown> {
    const response = await fetch(`${this.baseUrl}/stream`, {
      method: "POST",
      headers: this.headers,
      body: JSON.stringify({
        messages,
        model: options.model || "claude-sonnet-4-20250514",
        system: options.system,
        max_tokens: options.maxTokens || 1024,
        temperature: options.temperature || 0,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "Failed to stream message");
    }

    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error("Response body is not readable");
    }

    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        if (line.startsWith("data: ")) {
          const data = line.slice(6);
          if (data === "[DONE]") {
            return;
          }
          try {
            const event = JSON.parse(data);
            yield event;
          } catch (e) {
            console.error("Failed to parse SSE data:", data);
          }
        }
      }
    }
  }

  // Convenience method for simple chat
  async chat(
    prompt: string,
    options: ChatOptions = {
      model: "claude-sonnet-4-20250514",
      temperature: 0.7,
      maxTokens: 2048,
    }
  ): Promise<string> {
    const messages: ChatMessage[] = [{ role: "user", content: prompt }];
    const response = await this.sendMessage(messages, options);

    if (response.content && response.content.length > 0) {
      const textContent = response.content.find((c) => c.type === "text");
      return textContent?.text || "";
    }

    return "";
  }

  // Convenience method for streaming chat
  async *streamChat(
    prompt: string,
    options: ChatOptions = {}
  ): AsyncGenerator<string, void, unknown> {
    const messages: ChatMessage[] = [{ role: "user", content: prompt }];

    for await (const event of this.streamMessage(messages, options)) {
      if (
        event.type === "content_block_delta" &&
        event.delta.type === "text_delta"
      ) {
        yield event.delta.text;
      }
    }
  }
}

// Export a default instance
export const claude = new ClaudeClient();
