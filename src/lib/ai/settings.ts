import { z } from "zod";

import { DEFAULT_PROVIDER, PROVIDER_META } from "./registry";
import { ProviderIdSchema, type ProviderId } from "./types";

/**
 * Non-secret AI preferences (provider and model per provider). Stored in plain localStorage:
 * keys never live here, they are encrypted separately by keyStore.ts.
 */
export const SETTINGS_STORAGE_KEY = "outbreaklens.aiSettings.v1";

export const AiSettingsSchema = z.object({
  provider: ProviderIdSchema,
  models: z.partialRecord(ProviderIdSchema, z.string().min(1).max(120)),
});
export type AiSettings = z.infer<typeof AiSettingsSchema>;

export const DEFAULT_AI_SETTINGS: AiSettings = { provider: DEFAULT_PROVIDER, models: {} };

export function modelFor(settings: AiSettings, provider: ProviderId = settings.provider): string {
  return settings.models[provider] ?? PROVIDER_META[provider].defaultModel;
}

export function readAiSettings(): AiSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_AI_SETTINGS;
    const parsed = AiSettingsSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : DEFAULT_AI_SETTINGS;
  } catch {
    return DEFAULT_AI_SETTINGS;
  }
}

export function writeAiSettings(settings: AiSettings): void {
  localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(AiSettingsSchema.parse(settings)));
}
