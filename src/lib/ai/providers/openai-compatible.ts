import { missingKeyError } from "../errors";
import { guardStream, request } from "../http";
import { readSSE } from "../stream";
import type { ChatMessage, FetchLike, LLMProvider, ProviderRuntimeConfig } from "../types";

export const OPENAI_BASE_URL = "https://api.openai.com/v1";
export const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";

interface ChatCompletionChunk {
  choices?: { delta?: { content?: string | null } }[];
}

export function toOpenAIMessages(
  system: string,
  messages: readonly ChatMessage[],
): { role: "system" | "user" | "assistant"; content: string }[] {
  return [
    { role: "system", content: system },
    ...messages.map((m) => ({ role: m.role, content: m.text })),
  ];
}

interface Options {
  id: "openai" | "openrouter";
  baseUrl: string;
  extraHeaders?: Record<string, string>;
  testPath: (model: string) => string;
  fetchImpl?: FetchLike;
}

/** Shared adapter for OpenAI and OpenAI-compatible APIs (OpenRouter). */
export function createOpenAICompatibleProvider(
  config: ProviderRuntimeConfig,
  options: Options,
): LLMProvider {
  const { id, baseUrl, fetchImpl } = options;
  const { model } = config;
  const headers = (): Record<string, string> => {
    if (!config.apiKey) throw missingKeyError(id);
    return { Authorization: `Bearer ${config.apiKey}`, ...options.extraHeaders };
  };

  return {
    id,
    model,
    async *streamText({ system, messages, signal }) {
      const response = await request({
        provider: id,
        model,
        url: `${baseUrl}/chat/completions`,
        headers: headers(),
        signal,
        fetchImpl,
        body: { model, stream: true, messages: toOpenAIMessages(system, messages) },
      });
      for await (const data of guardStream(id, readSSE(response))) {
        if (data === "[DONE]") return;
        let chunk: ChatCompletionChunk;
        try {
          chunk = JSON.parse(data) as ChatCompletionChunk;
        } catch {
          continue; // keep-alive comments or partial frames
        }
        const delta = chunk.choices?.[0]?.delta?.content;
        if (delta) yield delta;
      }
    },
    async testConnection(signal) {
      await request({
        provider: id,
        model,
        url: `${baseUrl}${options.testPath(model)}`,
        headers: headers(),
        signal,
        fetchImpl,
      });
    },
  };
}

export function createOpenAIProvider(config: ProviderRuntimeConfig, fetchImpl?: FetchLike) {
  return createOpenAICompatibleProvider(config, {
    id: "openai",
    baseUrl: OPENAI_BASE_URL,
    testPath: (model) => `/models/${encodeURIComponent(model)}`,
    fetchImpl,
  });
}

export function createOpenRouterProvider(config: ProviderRuntimeConfig, fetchImpl?: FetchLike) {
  const extraHeaders: Record<string, string> = { "X-Title": "OutbreakLens" };
  if (typeof window !== "undefined") extraHeaders["HTTP-Referer"] = window.location.origin;
  return createOpenAICompatibleProvider(config, {
    id: "openrouter",
    baseUrl: OPENROUTER_BASE_URL,
    extraHeaders,
    // Validates the key without spending tokens.
    testPath: () => "/key",
    fetchImpl,
  });
}
