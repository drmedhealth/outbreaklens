import { ProviderError, hintFor, missingKeyError } from "../errors";
import { guardStream, request } from "../http";
import { readSSE } from "../stream";
import type { ChatMessage, FetchLike, LLMProvider, ProviderRuntimeConfig } from "../types";

export const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta";

interface GeminiResponse {
  promptFeedback?: { blockReason?: string };
  candidates?: {
    finishReason?: string;
    content?: { parts?: { text?: string; thought?: boolean }[] };
  }[];
}

export function toGeminiContents(messages: readonly ChatMessage[]) {
  return messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.text }],
  }));
}

const BLOCKED = new Set(["SAFETY", "RECITATION", "PROHIBITED_CONTENT", "BLOCKLIST", "SPII"]);

export function readGeminiText(json: GeminiResponse): string {
  const reason = json.promptFeedback?.blockReason ?? json.candidates?.[0]?.finishReason;
  if (reason && (json.promptFeedback?.blockReason || BLOCKED.has(reason))) {
    throw new ProviderError({
      kind: "refusal",
      provider: "gemini",
      message: `Gemini stopped the response (${reason}).`,
      hint: hintFor("refusal", "gemini"),
    });
  }
  return (json.candidates?.[0]?.content?.parts ?? [])
    .filter((part) => !part.thought)
    .map((part) => part.text ?? "")
    .join("");
}

export function createGeminiProvider(
  config: ProviderRuntimeConfig,
  fetchImpl?: FetchLike,
): LLMProvider {
  const { model } = config;
  const modelPath = `${GEMINI_BASE_URL}/models/${encodeURIComponent(model)}`;
  const headers = (): Record<string, string> => {
    if (!config.apiKey) throw missingKeyError("gemini");
    return { "x-goog-api-key": config.apiKey };
  };
  return {
    id: "gemini",
    model,
    async *streamText({ system, messages, signal }) {
      const response = await request({
        provider: "gemini",
        model,
        url: `${modelPath}:streamGenerateContent?alt=sse`,
        headers: headers(),
        signal,
        fetchImpl,
        body: {
          systemInstruction: { parts: [{ text: system }] },
          contents: toGeminiContents(messages),
        },
      });
      for await (const data of guardStream("gemini", readSSE(response))) {
        let chunk: GeminiResponse;
        try {
          chunk = JSON.parse(data) as GeminiResponse;
        } catch {
          continue;
        }
        const text = readGeminiText(chunk);
        if (text) yield text;
      }
    },
    async testConnection(signal) {
      await request({
        provider: "gemini",
        model,
        url: modelPath,
        headers: headers(),
        signal,
        fetchImpl,
      });
    },
  };
}
