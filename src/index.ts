import type { ClaudeClient } from "./api/claude.ts";
import type { WebLLM } from "./local/web-llm.ts";

const localLLM = false;

type HTMLEditor = HTMLElement & {
  llm: WebLLM | ClaudeClient;
  showAIModal: (message: string) => void;
  getAISuggestions: () => Promise<string>;
};

/**
 * Load the LLM for the editor
 * @param editor - The editor to load the LLM for
 * @returns The LLM instance
 */
export async function loadLLM(editor: HTMLEditor) {
  if (localLLM) {
    const { WebLLM } = await import("./local/web-llm.ts");
    editor.llm = new WebLLM();
    await editor.llm.load();
  } else {
    const { ClaudeClient } = await import("./api/claude.ts");
    editor.llm = new ClaudeClient();
  }

  // Add AI-powered features
  editor.addEventListener("ai-assist", async (event) => {
    if (event instanceof CustomEvent) {
      const { prompt, callback } = event.detail;

      if (!aiEnabled) {
        callback(
          "AI features are not available. Please configure API key to enable AI assistance."
        );
        return;
      }

      try {
        // Use chatJSON if the prompt asks for JSON output
        const response = await editor.llm.chatJSON(prompt);

        callback(response);
      } catch (error) {
        console.error("LLM error:", error);
        callback(
          `Error: ${error instanceof Error ? error.message : "Unknown error"}`
        );
      }
    }
  });

  // Add AI autocomplete suggestions
  /* editor.addEventListener("ai-autocomplete", async (event) => {
    if (event instanceof CustomEvent) {
      const { context, callback } = event.detail;

      if (!aiEnabled) {
        callback(""); // Return empty for autocomplete when AI is disabled
        return;
      }

      try {
        const prompt = `Given this HTML/CSS context, suggest the next code completion:\n\n${context}\n\nProvide only the code completion, no explanation.`;
        const response = await llm.chat(prompt, {
          model: "claude-sonnet-4-20250514",
          temperature: 0.3,
          maxTokens: 200,
        });
        callback(response.trim());
      } catch (error) {
        console.error("Claude autocomplete error:", error);
        callback("");
      }
    }
  }); */

  // Check if Claude API is available
  let aiEnabled = false;
  try {
    const health = await editor.llm.checkHealth();
    aiEnabled = health.hasApiKey;
    if (!aiEnabled) {
      console.warn("AI features disabled: No API key configured");
    }
  } catch (error) {
    console.warn(
      "AI features disabled: Unable to connect to Claude API",
      error
    );
  }

  console.log("[inject] Editor ready event received, starting WebLLM loading");

  // Check if elements exist before starting
  const nodeEditor = (editor as any)._nodeEditor;
  if (nodeEditor && nodeEditor.shadowRoot) {
    const promptInput = nodeEditor.shadowRoot.getElementById("prompt-input");
    const loadingContainer =
      nodeEditor.shadowRoot.getElementById("loading-circle");
    console.log(
      "[inject] Pre-loading check - promptInput:",
      !!promptInput,
      "loadingContainer:",
      !!loadingContainer
    );
  }

  /*   try {
    await startWebLLMLoading();
    console.log("[inject] WebLLM loading completed");
  } catch (error) {
    console.error("[inject] WebLLM loading failed:", error);
  } */

  // Track AI availability globally
  let globalAiEnabled = false;

  // Add keyboard shortcut for AI assist
  document.addEventListener("keydown", async (e) => {
    // Ctrl/Cmd + Shift + A for AI assist
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === "A") {
      e.preventDefault();

      const editor = document.querySelector("html-editor") as HTMLEditor;
      if (!editor) return;

      // Check AI availability if not already checked
      if (globalAiEnabled === false) {
        try {
          const health = await editor.llm.checkHealth();
          globalAiEnabled = health.hasApiKey;
        } catch (error) {
          globalAiEnabled = false;
        }
      }

      if (!globalAiEnabled) {
        editor.showAIModal(
          "AI features are not available. Please configure the API key in your .env file to enable AI assistance."
        );
        return;
      }

      const selection = window.getSelection();
      const selectedText = selection?.toString();

      if (selectedText) {
        const prompt = `Help me improve this code:\n\n${selectedText}`;
        try {
          const response = await editor.llm.chat(prompt, {
            model: "claude-sonnet-4-20250514",
            temperature: 0.7,
          });

          // Use the editor's showAIModal method
          editor.showAIModal(response);
        } catch (error) {
          console.error("AI assist error:", error);
          editor.showAIModal(
            `Error: ${error instanceof Error ? error.message : "Unknown error"}`
          );
        }
      } else {
        // If no text selected, use the editor's element selection
        const suggestions = await editor.getAISuggestions();
        editor.showAIModal(suggestions);
      }
    }
  });
}
