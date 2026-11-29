import { z } from "zod";

export const PROVIDER_IDS = ["anthropic", "openai", "gemini", "openrouter"] as const;
export const ProviderIdSchema = z.enum(PROVIDER_IDS);
export type ProviderId = z.infer<typeof ProviderIdSchema>;

export interface ChatMessage {
  role: "user" | "assistant";
  text: string;
}

export interface StreamTextRequest {
  system: string;
  messages: readonly ChatMessage[];
  signal?: AbortSignal;
}

/** Common interface every provider adapter implements. */
export interface LLMProvider {
  readonly id: ProviderId;
  readonly model: string;
  /** Streams plain text deltas. */
  streamText(request: StreamTextRequest): AsyncGenerator<string, void, undefined>;
  /** Cheap authenticated request to verify the key and model. */
  testConnection(signal?: AbortSignal): Promise<void>;
}

export interface ProviderRuntimeConfig {
  id: ProviderId;
  apiKey: string | null;
  model: string;
}

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;
