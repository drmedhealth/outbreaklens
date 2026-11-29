import { createAnthropicProvider } from "./providers/anthropic";
import { createGeminiProvider } from "./providers/gemini";
import { createOpenAIProvider, createOpenRouterProvider } from "./providers/openai-compatible";
import type { LLMProvider, ProviderRuntimeConfig } from "./types";

export function createProvider(config: ProviderRuntimeConfig): LLMProvider {
  switch (config.id) {
    case "anthropic":
      return createAnthropicProvider(config);
    case "openai":
      return createOpenAIProvider(config);
    case "gemini":
      return createGeminiProvider(config);
    case "openrouter":
      return createOpenRouterProvider(config);
  }
}

/** Collects a stream into one string (used by the weekly GitHub Action). */
export async function collectText(
  stream: AsyncGenerator<string, void, undefined>,
): Promise<string> {
  let text = "";
  for await (const delta of stream) text += delta;
  return text.trim();
}

export { PROVIDER_META, DEFAULT_PROVIDER } from "./registry";
export { ProviderError, toErrorInfo, isAbortError, type ErrorInfo } from "./errors";
export type { LLMProvider, ProviderId, ProviderRuntimeConfig } from "./types";
