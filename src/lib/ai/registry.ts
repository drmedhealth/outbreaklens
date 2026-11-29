import type { ProviderId } from "./types";

export interface ModelOption {
  id: string;
  note: string;
}

export interface ProviderMeta {
  id: ProviderId;
  label: string;
  defaultModel: string;
  modelOptions: readonly ModelOption[];
  keyUrl: string;
  keyPlaceholder: string;
  /** Origin the browser talks to; must also be listed in the CSP connect-src. */
  origin: string;
  note: string;
}

export const PROVIDER_META: Readonly<Record<ProviderId, ProviderMeta>> = {
  anthropic: {
    id: "anthropic",
    label: "Anthropic",
    defaultModel: "claude-opus-5-5",
    modelOptions: [
      { id: "claude-opus-5-5", note: "best quality" },
      { id: "claude-sonnet-5-5", note: "faster, lower cost" },
      { id: "claude-haiku-5-5", note: "fastest, lowest cost" },
    ],
    keyUrl: "https://platform.claude.com/settings/keys",
    keyPlaceholder: "sk-ant-…",
    origin: "https://api.anthropic.com",
    note: "Default. Official Anthropic SDK, called directly from your browser.",
  },
  openai: {
    id: "openai",
    label: "OpenAI",
    defaultModel: "gpt-5.5",
    modelOptions: [
      { id: "gpt-5.5", note: "best quality" },
      { id: "gpt-5.4-mini", note: "faster, lower cost" },
    ],
    keyUrl: "https://platform.openai.com/api-keys",
    keyPlaceholder: "sk-…",
    origin: "https://api.openai.com",
    note: "Chat Completions API.",
  },
  gemini: {
    id: "gemini",
    label: "Google Gemini",
    defaultModel: "gemini-3.8-flash",
    modelOptions: [
      { id: "gemini-3.8-flash", note: "recommended" },
      { id: "gemini-3.5-flash-lite", note: "lowest cost" },
    ],
    keyUrl: "https://aistudio.google.com/apikey",
    keyPlaceholder: "AIza…",
    origin: "https://generativelanguage.googleapis.com",
    note: "generateContent API.",
  },
  openrouter: {
    id: "openrouter",
    label: "OpenRouter",
    defaultModel: "anthropic/claude-opus-5.5",
    modelOptions: [
      { id: "anthropic/claude-opus-5.5", note: "best quality" },
      { id: "anthropic/claude-sonnet-5.5", note: "faster, lower cost" },
      { id: "openai/gpt-5.5", note: "OpenAI" },
      { id: "google/gemini-3.8-flash", note: "Google" },
    ],
    keyUrl: "https://openrouter.ai/settings/keys",
    keyPlaceholder: "sk-or-…",
    origin: "https://openrouter.ai",
    note: "One key, many models.",
  },
};

export const DEFAULT_PROVIDER: ProviderId = "anthropic";
