import { ChatOptions } from "../api/claude.ts";
import models from "./web-llm/models.json" with { type: "json" };

export class WebLLM extends EventTarget {
  webllm: any;
  selectedModel = models["Qwen2.5-Coder-0.5B"];
  engine: any;
  private loadingProgress: number = 0;
  private isLoading: boolean = false;

  constructor() {
    super();
    // Don't automatically load - let inject.ts control when to start loading
  }

  async load() {
    console.log("[WebLLM] Starting load...");
    this.isLoading = true;
    this.dispatchEvent(new CustomEvent("loadingStart"));

    this.webllm = (await import("https://esm.run/@mlc-ai/web-llm")) as any;
    console.log("[WebLLM] Module imported:", this.webllm);

    const initProgressCallback = (report: any) => {
      console.log("[WebLLM] Progress callback:", report);
      console.log("[WebLLM] Report type:", typeof report);
      console.log("[WebLLM] Report keys:", Object.keys(report));

      let reportText = report.text || report;
      if (typeof reportText === "string") {
        // First try to extract from fraction pattern like [29/30]
        const fractionMatch = reportText.match(/\[(\d+)\/(\d+)\]/);
        if (fractionMatch) {
          const current = parseInt(fractionMatch[1]);
          const total = parseInt(fractionMatch[2]);
          if (total > 0) {
            this.loadingProgress = (current / total) * 100;
            console.log(
              `[WebLLM] Extracted progress from fraction: ${current}/${total} = ${this.loadingProgress}%`
            );
          }
        } else {
          // Fallback to percentage pattern
          const progressMatch = reportText.match(/(\d+(\.\d+)?)%/);
          if (progressMatch) {
            this.loadingProgress = parseFloat(progressMatch[1]);
            console.log(
              `[WebLLM] Extracted progress from percentage: ${this.loadingProgress}%`
            );
          }
        }
      } else if (report.progress !== undefined) {
        this.loadingProgress = report.progress * 100;
        console.log(
          `[WebLLM] Extracted progress from report.progress: ${this.loadingProgress}%`
        );
      }

      console.log("[WebLLM] Final progress:", this.loadingProgress);

      // Dispatch progress event
      this.dispatchEvent(
        new CustomEvent("loadingProgress", {
          detail: {
            progress: this.loadingProgress,
            text: reportText,
          },
        })
      );
    };

    console.log("Models available:", this.webllm.prebuiltAppConfig.model_list);

    try {
      this.engine = await this.webllm.CreateMLCEngine(
        this.selectedModel,
        {
          initProgressCallback: initProgressCallback,
          logLevel: "INFO", // specify the log level
        },
        // customize kv cache, use either context_window_size or sliding_window_size (with attention sink)
        {
          // context_window_size: 4096,
          // sliding_window_size: 1024,
          // attention_sink_size: 4,
        }
      );

      this.isLoading = false;
      this.loadingProgress = 100;

      // Dispatch a final progress event with 100% before completing
      this.dispatchEvent(
        new CustomEvent("loadingProgress", {
          detail: {
            progress: 100,
            text: "Loading complete",
          },
        })
      );

      // Small delay to ensure the 100% progress is visually shown
      setTimeout(() => {
        this.dispatchEvent(new CustomEvent("loadingComplete"));
      }, 300);
    } catch (error) {
      this.isLoading = false;
      this.dispatchEvent(new CustomEvent("loadingError", { detail: error }));
      throw error;
    }

    // Option 2: Specify your own model other than the prebuilt ones
    // const appConfig: any = {
    //   model_list: [
    //     {
    //       model: "https://huggingface.co/mlc-ai/Llama-3.1-8B-Instruct-q4f32_1-MLC",
    //       model_id: "Llama-3.1-8B-Instruct-q4f32_1-MLC",
    //       model_lib:
    //         webllm.modelLibURLPrefix +
    //         webllm.modelVersion +
    //         "/Llama-3_1-8B-Instruct-q4f32_1-ctx4k_cs1k-webgpu.wasm",
    //       overrides: {
    //         context_window_size: 2048,
    //       },
    //     },
    //   ],
    // };
    // const engine: any = await webllm.CreateMLCEngine(
    //   selectedModel,
    //   { appConfig: appConfig, initProgressCallback: initProgressCallback },
    // );

    // Option 3: Instantiate MLCEngine() and call reload() separately
    // const engine: any = new webllm.MLCEngine({
    //   appConfig: appConfig, // if do not specify, we use webllm.prebuiltAppConfig
    //   initProgressCallback: initProgressCallback,
    // });
    // await engine.reload(selectedModel);
  }

  async checkHealth(): Promise<{ status: string; hasApiKey: boolean }> {
    return {
      status:
        this.engine != null
          ? "ready"
          : this.isLoading
            ? "loading"
            : "not-loaded",
      hasApiKey: true,
    };
  }

  getLoadingProgress(): number {
    return this.loadingProgress;
  }

  isModelLoading(): boolean {
    return this.isLoading;
  }

  // Convenience method for simple chat
  async chat(prompt: string, _: ChatOptions = {}): Promise<string> {
    const reply0 = await this.engine.chat.completions.create({
      messages: [{ role: "user", content: prompt }],
      // below configurations are all optional
    });

    console.log(reply0);
    console.log(reply0.usage);

    return reply0.choices[0].message.content;
  }

  // Method for JSON responses - ensures clean JSON output
  async chatJSON(prompt: string): Promise<string> {
    // Add instruction to output raw JSON without markdown formatting
    const jsonPrompt =
      prompt +
      "\n\nIMPORTANT: Output ONLY valid JSON without any markdown formatting, code blocks, or backticks.";

    const reply = await this.engine.chat.completions.create({
      messages: [
        /*     {
          role: "system",
          content:
            "You are a helpful assistant that outputs only valid JSON. Never use markdown code blocks or backticks in your response.",
        }, */
        { role: "user", content: jsonPrompt },
      ],
      temperature: 0.1, // Lower temperature for more consistent JSON output
      response_format: { type: "json_object" }, // Uncomment if WebLLM supports this
    });

    console.log(reply.choices[0].message.content);
    return reply.choices[0].message.content;
  }
}

export async function load() {
  const webllm = new WebLLM();

  // Add import map for @huggingface/transformers
  if (!document.querySelector('script[type="importmap"]')) {
    const importMapScript = document.createElement("script");
    importMapScript.type = "importmap";
    importMapScript.textContent = JSON.stringify({
      imports: {
        "@huggingface/transformers":
          "https://unpkg.com/@huggingface/transformers@latest/dist/transformers.min.js",
      },
    });
    document.head.insertBefore(importMapScript, document.head.firstChild);
  }

  // Set up WebLLM event listeners BEFORE importing webllm to catch initial load
  let llmLoadingStarted = false;

  webllm.addEventListener("loadingStart", () => {
    console.log("[inject] WebLLM loadingStart event received");
    llmLoadingStarted = true;
    // Notify all editors about loading start
    const editors = document.querySelectorAll("html-editor");
    console.log("[inject] Found editors:", editors.length);
    editors.forEach((editor) => {
      const event = new CustomEvent("llm-loading-start");
      editor.dispatchEvent(event);
    });
  });

  webllm.addEventListener("loadingProgress", (event: any) => {
    const progress = event.detail.progress || 0;
    console.log("[inject] WebLLM loadingProgress event received:", progress);
    // Notify all editors about loading progress
    const editors = document.querySelectorAll("html-editor");
    editors.forEach((editor) => {
      const progressEvent = new CustomEvent("llm-loading-progress", {
        detail: { progress },
      });
      editor.dispatchEvent(progressEvent);
    });
  });

  webllm.addEventListener("loadingComplete", () => {
    console.log("[inject] WebLLM loadingComplete event received");
    llmLoadingStarted = false;
    // Notify all editors about loading complete
    const editors = document.querySelectorAll("html-editor");
    editors.forEach((editor) => {
      const event = new CustomEvent("llm-loading-complete");
      editor.dispatchEvent(event);
    });
  });

  webllm.addEventListener("loadingError", () => {
    console.log("[inject] WebLLM loadingError event received");
    llmLoadingStarted = false;
    // Notify all editors about loading error
    const editors = document.querySelectorAll("html-editor");
    editors.forEach((editor) => {
      const event = new CustomEvent("llm-loading-error");
      editor.dispatchEvent(event);
    });
  });
}
