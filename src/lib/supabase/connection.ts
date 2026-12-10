import { getSupabaseEnv } from "./env";

const HEALTH_CHECK_TIMEOUT_MS = 5000;

export type SupabaseConnectionResult =
  | { ok: true; host: string }
  | { ok: false; reason: string };

/**
 * Supabase に接続できるかを確かめる。例外は投げず、結果を値で返す。
 *
 * publishable key は `GET /rest/v1/` では 401 になるため、
 * テーブルに依存しない `/auth/v1/health` に API キーを付けて問い合わせる。
 */
export async function checkSupabaseConnection(): Promise<SupabaseConnectionResult> {
  let url: string;
  let publishableKey: string;
  try {
    ({ url, publishableKey } = getSupabaseEnv());
  } catch (error) {
    return { ok: false, reason: toMessage(error) };
  }

  let healthUrl: URL;
  try {
    healthUrl = new URL("/auth/v1/health", url);
  } catch {
    return {
      ok: false,
      reason: "NEXT_PUBLIC_SUPABASE_URL が URL の形式になっていません",
    };
  }

  try {
    const response = await fetch(healthUrl, {
      headers: { apikey: publishableKey },
      signal: AbortSignal.timeout(HEALTH_CHECK_TIMEOUT_MS),
    });

    if (response.ok) {
      return { ok: true, host: healthUrl.host };
    }
    if (response.status === 401 || response.status === 403) {
      return {
        ok: false,
        reason: `API キーが無効です(HTTP ${response.status})`,
      };
    }
    return { ok: false, reason: `HTTP ${response.status} が返されました` };
  } catch (error) {
    if (error instanceof DOMException && error.name === "TimeoutError") {
      return {
        ok: false,
        reason: `${HEALTH_CHECK_TIMEOUT_MS / 1000} 秒以内に応答がありませんでした`,
      };
    }
    return { ok: false, reason: toMessage(error) };
  }
}

function toMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
