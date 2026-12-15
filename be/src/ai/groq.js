import { env } from "../config/env.js";

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
export const isAiConfigured = Boolean(env.ai.groqApiKey);

if (!isAiConfigured) console.warn("AI (GROQ_API_KEY) is not configured – the chatbot will be unavailable.");

export class AiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

// When the main model hits Groq's free-tier rate limit, try the next one (each model has its own limit).
const FALLBACK_MODELS = ["openai/gpt-oss-20b", "qwen/qwen3.8-27b"];
const modelChain = () => [...new Set([env.ai.model, ...FALLBACK_MODELS])];

const callGroq = async (model, { messages, tools, temperature, maxTokens, json, reasoning }) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30_000);
  try {
    const res = await fetch(GROQ_URL, {
      method: "POST",
      signal: controller.signal,
      headers: { Authorization: `Bearer ${env.ai.groqApiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages,
        ...(tools?.length ? { tools, tool_choice: "auto" } : {}),
        temperature,
        max_completion_tokens: maxTokens,
        ...(json ? { response_format: { type: "json_object" } } : {}),
        // gpt-oss models think before answering; "low" keeps writing tasks fast and cheap.
        ...(reasoning && model.startsWith("openai/gpt-oss") ? { reasoning_effort: reasoning } : {}),
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const status = res.status === 429 || res.status === 413 ? 429 : res.status === 404 ? 404 : 502;
      throw new AiError(data?.error?.message || `Groq API error ${res.status}`, status);
    }
    return data.choices?.[0]?.message ?? { role: "assistant", content: "" };
  } catch (error) {
    if (error.name === "AbortError") throw new AiError("AI took too long to answer", 504);
    throw error;
  } finally {
    clearTimeout(timer);
  }
};

/** One chat-completion round trip (OpenAI-compatible). Returns the assistant message. */
export const groqChat = async ({ messages, tools, temperature = 0.3, maxTokens = 1200, json = false, reasoning }) => {
  if (!isAiConfigured) throw new AiError("AI is not configured", 503);
  let lastError;
  for (const model of modelChain()) {
    try {
      return await callGroq(model, { messages, tools, temperature, maxTokens, json, reasoning });
    } catch (error) {
      lastError = error;
      // Rate-limited or model gone → next model; anything else is a real error.
      if (!(error instanceof AiError) || ![429, 404].includes(error.status)) throw error;
      console.warn(`Groq ${model}: ${error.message.slice(0, 120)} – trying the next model`);
    }
  }
  throw lastError;
};
