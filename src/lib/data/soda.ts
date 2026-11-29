import { z } from "zod";

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export type DataErrorKind = "network" | "http" | "invalid" | "timeout" | "aborted";

export class DataError extends Error {
  readonly kind: DataErrorKind;
  readonly status: number | null;

  constructor(kind: DataErrorKind, message: string, status: number | null = null, cause?: unknown) {
    super(message, { cause });
    this.name = "DataError";
    this.kind = kind;
    this.status = status;
  }
}

export interface FetchJsonOptions {
  signal?: AbortSignal;
  fetchImpl?: FetchLike;
  timeoutMs?: number;
}

const DEFAULT_TIMEOUT_MS = 20_000;

/**
 * Fetches JSON and validates it with zod. CDC occasionally changes columns; validating at the
 * boundary turns that into a clear "data format changed" error instead of NaNs in a chart.
 */
export async function fetchJson<T>(
  url: string,
  schema: z.ZodType<T>,
  options: FetchJsonOptions = {},
): Promise<T> {
  const fetchImpl = options.fetchImpl ?? ((input, init) => globalThis.fetch(input, init));
  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(new DOMException("timeout", "TimeoutError")),
    options.timeoutMs ?? DEFAULT_TIMEOUT_MS,
  );
  const onAbort = () => controller.abort(options.signal?.reason);
  options.signal?.addEventListener("abort", onAbort, { once: true });

  let response: Response;
  try {
    response = await fetchImpl(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      // Aggregate public data: no credentials, no referrer details needed.
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
  } catch (error) {
    if (options.signal?.aborted) throw new DataError("aborted", "Request cancelled.", null, error);
    if (controller.signal.aborted) {
      throw new DataError("timeout", "CDC took too long to respond.", null, error);
    }
    throw new DataError("network", "Could not reach data.cdc.gov.", null, error);
  } finally {
    clearTimeout(timeout);
    options.signal?.removeEventListener("abort", onAbort);
  }

  if (!response.ok) {
    throw new DataError("http", `CDC returned HTTP ${response.status}.`, response.status);
  }
  let body: unknown;
  try {
    body = await response.json();
  } catch (error) {
    throw new DataError("invalid", "CDC returned a response that is not JSON.", null, error);
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new DataError(
      "invalid",
      `CDC data did not match the expected format: ${parsed.error.issues[0]?.message ?? "unknown"}`,
      null,
      parsed.error,
    );
  }
  return parsed.data;
}

/** Socrata returns every value as a string; this turns numeric strings into numbers. */
export const numeric = z
  .union([z.string(), z.number()])
  .transform((v) => (typeof v === "number" ? v : Number(v)))
  .refine((v) => Number.isFinite(v), { message: "Expected a number" });

export const optionalNumeric = z
  .union([z.string(), z.number(), z.null()])
  .optional()
  .transform((v) => {
    if (v == null || v === "") return null;
    const n = typeof v === "number" ? v : Number(v);
    return Number.isFinite(n) ? n : null;
  });

/** Dates arrive as "2026-11-14" or "2026-11-14T00:00:00.000"; we keep the ISO date part. */
export const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}/, "Expected an ISO date")
  .transform((v) => v.slice(0, 10));
