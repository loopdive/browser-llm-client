import {
  pipeline,
  TextGenerationPipeline,
  TextStreamer,
} from "@huggingface/transformers";

const models: Record<
  string,
  {
    name: string;
    dtype?: DType;
  }
> = {
  "gemma-3-270m-it": {
    name: "onnx-community/gemma-3-270m-it-ONNX",
    dtype: "fp32",
  },
  "OpenReasoning-Nemotron-1.5B": {
    name: "onnx-community/OpenReasoning-Nemotron-1.5B-ONNX",
    dtype: "q4",
  },
  "Phi-4-mini-instruct": {
    name: "onnx-community/Phi-4-mini-instruct-ONNX-GQA",
    dtype: "q4f16",
  },
  "Qwen2.5-Coder-0.5B-Instruct": {
    name: "onnx-community/Qwen2.5-Coder-0.5B-Instruct",
    dtype: "q4",
  },
  "Qwen2.5-Coder-1.5B-Instruct": {
    name: "onnx-community/Qwen2.5-Coder-1.5B-Instruct",
    dtype: "q4",
  },
};

const model = models["Qwen2.5-Coder-0.5B-Instruct"];

export class LocalBrowserLLMONNX {
  private generator?: TextGenerationPipeline;

  constructor() {
    this.init();
  }

  async init() {
    try {
      // Check WebGPU support first
      let useWebGPU = true;

      if (!navigator.gpu) {
        console.warn(
          "WebGPU is not supported in this browser. Falling back to WASM backend."
        );
        useWebGPU = false;
      } else {
        const adapter = await navigator.gpu.requestAdapter();
        if (!adapter) {
          console.warn(
            "Failed to get WebGPU adapter. Falling back to WASM backend."
          );
          useWebGPU = false;
        }
      }

      // Try with appropriate backend
      if (useWebGPU) {
        try {
          this.generator = await pipeline("text-generation", model.name, {
            dtype: model.dtype as DType,
            device: "webgpu",
            progress_callback: (item) => this.handleProgress(item),
          });
          console.log("Successfully initialized with WebGPU backend");
        } catch (webgpuError) {
          console.warn(
            "WebGPU initialization failed, falling back to WASM:",
            webgpuError
          );
          useWebGPU = false;
        }
      }
      
      // Fallback to WASM if WebGPU failed or wasn't available
      if (!useWebGPU) {
        this.generator = await pipeline("text-generation", model.name, {
          dtype: model.dtype as DType,
          device: "wasm",
          progress_callback: (item) => this.handleProgress(item),
        });
        console.log("Successfully initialized with WASM backend");
      }
    } catch (error) {
      console.error("Failed to initialize Gemma model:", error);
      throw new Error(`Model initialization failed: ${error}`);
    }
  }

  private handleProgress(item: any) {
    // Log the full item to understand its structure
    console.log("PROGRESS_ITEM:", item);

    if (item.status === "progress" && typeof item.progress === "number") {
      // Progress might already be 0-1 or might be 0-100
      const progress = item.progress <= 1 ? item.progress : item.progress / 100;
      console.log("PROGRESS_VALUE:", progress);
    } else if (item.status === "done") {
      console.log("PROGRESS_VALUE:", 1);
    } else if (item.status === "download" && item.progress) {
      // Handle download progress
      const progress = item.progress <= 1 ? item.progress : item.progress / 100;
      console.log("PROGRESS_VALUE:", progress);
    } else if (item.status === "ready") {
      console.log("PROGRESS_VALUE:", 1);
    }
  }

  async generate(prompt: string) {
    const messages = [
      { role: "system", content: "You are an HTML/CSS assistant." },
      { role: "user", content: prompt },
    ];

    if (!this.generator) {
      throw new Error("Generator not initialized");
    }

    // Generate a response
    const output = await this.generator(messages, {
      max_new_tokens: 512,
      do_sample: false,
      streamer: new TextStreamer(this.generator.tokenizer, {
        skip_prompt: true,
        skip_special_tokens: true,
        // callback_function: (text) => { /* Optional callback function */ },
      }),
    });
    const outputText = output[0].toString();
    console.log(outputText.at(-1));
    return outputText;
  }
}

type DType =
  | "fp32"
  | "q4"
  | "auto"
  | "fp16"
  | "q8"
  | "int8"
  | "uint8"
  | "bnb4"
  | "q4f16";
