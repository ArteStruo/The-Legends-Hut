"use client";

import type { FieldValues, Path, UseFormSetError } from "react-hook-form";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly fieldErrors: Record<string, string> = {},
    readonly code?: string,
  ) {
    super(message);
  }
}

/** Calls the API through the website's /backend proxy. Throws ApiError with any per-field messages. */
export async function api<T = unknown>(
  path: string,
  init: { method?: string; body?: unknown; signal?: AbortSignal } = {},
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/backend${path}`, {
      method: init.method ?? (init.body === undefined ? "GET" : "POST"),
      headers: init.body === undefined ? undefined : { "content-type": "application/json" },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      credentials: "same-origin",
      signal: init.signal,
      cache: "no-store",
    });
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    throw new ApiError("We couldn't reach the server. Check your connection and try again.", 0);
  }
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  let data: unknown = text;
  try {
    data = text ? JSON.parse(text) : undefined;
  } catch {
    /* not JSON */
  }
  if (!res.ok) {
    const d = (data ?? {}) as { message?: string | string[]; fieldErrors?: Record<string, string>; code?: string };
    const message = Array.isArray(d.message) ? d.message.join(" ") : d.message;
    throw new ApiError(
      message || (res.status === 429 ? "Too many attempts. Please wait a minute and try again." : "Something went wrong. Please try again."),
      res.status,
      d.fieldErrors ?? {},
      d.code,
    );
  }
  return data as T;
}

/** Shows the API's per-field errors under the matching form fields. Returns true if any were shown. */
export function applyFieldErrors<T extends FieldValues>(error: unknown, setError: UseFormSetError<T>, fields: readonly string[]) {
  if (!(error instanceof ApiError)) return false;
  let shown = false;
  for (const [key, message] of Object.entries(error.fieldErrors)) {
    if (fields.includes(key)) {
      setError(key as Path<T>, { message });
      shown = true;
    }
  }
  return shown;
}
