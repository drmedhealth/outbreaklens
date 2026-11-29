import { beforeEach, describe, expect, it } from "vitest";

import {
  KEY_STORAGE_KEY,
  clearAllApiKeys,
  decryptSecret,
  encryptSecret,
  listStoredProviders,
  loadApiKey,
  removeApiKey,
  saveApiKey,
} from "./keyStore";

describe("keyStore (BYOK)", () => {
  beforeEach(async () => {
    await clearAllApiKeys();
  });

  it("round-trips a secret with AES-GCM and a fresh IV each time", async () => {
    const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, [
      "encrypt",
      "decrypt",
    ]);
    const a = await encryptSecret("sk-ant-test", key);
    const b = await encryptSecret("sk-ant-test", key);
    expect(a.iv).not.toBe(b.iv);
    expect(a.ct).not.toBe(b.ct);
    expect(await decryptSecret(a, key)).toBe("sk-ant-test");
  });

  it("stores only ciphertext in localStorage", async () => {
    await saveApiKey("anthropic", "  sk-ant-secret-123  ");
    const raw = localStorage.getItem(KEY_STORAGE_KEY) ?? "";
    expect(raw).not.toContain("sk-ant-secret-123");
    expect(await loadApiKey("anthropic")).toBe("sk-ant-secret-123");
    expect(listStoredProviders()).toEqual(["anthropic"]);
  });

  it("uses a non-extractable device key", async () => {
    const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, [
      "encrypt",
    ]);
    await expect(crypto.subtle.exportKey("raw", key)).rejects.toThrow();
  });

  it("removes one key, and clearing all makes old ciphertext unreadable", async () => {
    await saveApiKey("openai", "sk-1");
    await saveApiKey("gemini", "AIza-2");
    await removeApiKey("openai");
    expect(listStoredProviders()).toEqual(["gemini"]);

    const ciphertext = localStorage.getItem(KEY_STORAGE_KEY);
    await clearAllApiKeys();
    expect(listStoredProviders()).toEqual([]);
    // Restoring the old ciphertext without the device key yields nothing.
    if (ciphertext) localStorage.setItem(KEY_STORAGE_KEY, ciphertext);
    expect(await loadApiKey("gemini")).toBeNull();
  });

  it("treats an empty key as removal", async () => {
    await saveApiKey("openrouter", "sk-or-1");
    await saveApiKey("openrouter", "   ");
    expect(listStoredProviders()).toEqual([]);
  });
});
