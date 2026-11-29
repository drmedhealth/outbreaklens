import Anthropic from "@anthropic-ai/sdk";

import { ProviderError, hintFor, missingKeyError, type ProviderErrorKind } from "../errors";
import type { ChatMessage, LLMProvider, ProviderRuntimeConfig } from "../types";

type BetaMessage = Anthropic.Beta.BetaMessage;
type BetaMessageParam = Anthropic.Beta.BetaMessageParam;

/** The subset of the SDK client the adapter uses (injectable for tests). */
export type AnthropicClient = Pick<Anthropic, "beta" | "models">;

const MAX_TOKENS = 16_000;
/** Server-side refusal fallback: a declined request is retried on a suitable model. */
const BETAS: Anthropic.Beta.AnthropicBeta[] = ["server-side-fallback-2026-07-01"];
/** A short weekly summary does not need deep reasoning. */
const EFFORT = "low" as const;

export function createAnthropicClient(apiKey: string, browser: boolean): AnthropicClient {
  return new Anthropic({
    apiKey,
    // BYOK: in the browser the key goes straight to Anthropic, never to an OutbreakLens server.
    dangerouslyAllowBrowser: browser,
    maxRetries: 1,
  });
}

export function toAnthropicMessages(messages: readonly ChatMessage[]): BetaMessageParam[] {
  return messages.map((m) => ({ role: m.role, content: [{ type: "text", text: m.text }] }));
}

function kindForSdkError(error: unknown): ProviderErrorKind {
  if (error instanceof Anthropic.APIUserAbortError) return "aborted";
  if (error instanceof Anthropic.APIConnectionError) return "network";
  if (error instanceof Anthropic.AuthenticationError) return "auth";
  if (error instanceof Anthropic.PermissionDeniedError) return "auth";
  if (error instanceof Anthropic.NotFoundError) return "not_found";
  if (error instanceof Anthropic.RateLimitError) return "rate_limit";
  if (error instanceof Anthropic.InternalServerError) return "server";
  if (error instanceof Anthropic.APIError) return "bad_request";
  return "network";
}

export function mapAnthropicError(error: unknown, model: string): ProviderError {
  if (error instanceof ProviderError) return error;
  const kind = kindForSdkError(error);
  const status = error instanceof Anthropic.APIError ? (error.status ?? null) : null;
  const detail = error instanceof Error ? error.message : String(error);
  return new ProviderError({
    kind,
    provider: "anthropic",
    status,
    message: kind === "aborted" ? "Request cancelled." : `Anthropic: ${detail}`,
    hint: hintFor(kind, "anthropic", model),
    cause: error,
  });
}

/** Always inspect stop_reason before trusting the content. */
export function assertUsableMessage(message: BetaMessage): void {
  if (message.stop_reason === "refusal") {
    throw new ProviderError({
      kind: "refusal",
      provider: "anthropic",
      message: "The model declined this request.",
      hint: hintFor("refusal", "anthropic"),
    });
  }
  if (message.stop_reason === "max_tokens") {
    throw new ProviderError({
      kind: "truncated",
      provider: "anthropic",
      message: "The response hit the output token limit.",
      hint: hintFor("truncated", "anthropic"),
    });
  }
}

export function createAnthropicProvider(
  config: ProviderRuntimeConfig,
  createClient: (apiKey: string) => AnthropicClient = (key) =>
    createAnthropicClient(key, typeof window !== "undefined"),
): LLMProvider {
  const { apiKey, model } = config;
  const client = (): AnthropicClient => {
    if (!apiKey) throw missingKeyError("anthropic");
    return createClient(apiKey);
  };

  // claude-opus-5-5 always thinks adaptively, so `thinking` and sampling params are omitted.
  return {
    id: "anthropic",
    model,
    async *streamText({ system, messages, signal }) {
      try {
        const stream = client().beta.messages.stream(
          {
            model,
            max_tokens: MAX_TOKENS,
            betas: BETAS,
            fallbacks: "default",
            system,
            messages: toAnthropicMessages(messages),
            output_config: { effort: EFFORT },
          },
          { signal },
        );
        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            yield event.delta.text;
          }
        }
        assertUsableMessage(await stream.finalMessage());
      } catch (error) {
        throw mapAnthropicError(error, model);
      }
    },
    async testConnection(signal) {
      try {
        await client().models.retrieve(model, undefined, { signal });
      } catch (error) {
        throw mapAnthropicError(error, model);
      }
    },
  };
}
