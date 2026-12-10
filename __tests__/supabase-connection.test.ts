// @vitest-environment node
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { checkSupabaseConnection } from "@/lib/supabase/connection";

const SUPABASE_URL = "https://example-project.supabase.co";
const PUBLISHABLE_KEY = "sb_publishable_test";

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", SUPABASE_URL);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", PUBLISHABLE_KEY);
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

describe("checkSupabaseConnection", () => {
  test("ヘルスチェックが 200 を返すと、接続成功としてホスト名を返す", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 200 }));

    const result = await checkSupabaseConnection();

    expect(result).toEqual({ ok: true, host: "example-project.supabase.co" });
  });

  test("ヘルスチェックの URL に publishable key を apikey ヘッダーで付けて問い合わせる", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 200 }));

    await checkSupabaseConnection();

    const [requestUrl, init] = fetchMock.mock.calls[0];
    expect(String(requestUrl)).toBe(`${SUPABASE_URL}/auth/v1/health`);
    expect(new Headers(init?.headers).get("apikey")).toBe(PUBLISHABLE_KEY);
  });

  test("URL の環境変数が空文字だと、問い合わせずに変数名を示して失敗を返す", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");

    const result = await checkSupabaseConnection();

    expect(result).toEqual({
      ok: false,
      reason: "環境変数が設定されていません: NEXT_PUBLIC_SUPABASE_URL",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("両方の環境変数が未設定だと、両方の変数名を示して失敗を返す", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", undefined);
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", undefined);

    const result = await checkSupabaseConnection();

    expect(result).toEqual({
      ok: false,
      reason:
        "環境変数が設定されていません: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    });
  });

  test("URL の形式が不正だと、問い合わせずに失敗を返す", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "example-project.supabase.co");

    const result = await checkSupabaseConnection();

    expect(result).toEqual({
      ok: false,
      reason: "NEXT_PUBLIC_SUPABASE_URL が URL の形式になっていません",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("ヘルスチェックが 401 を返すと、API キーが無効として失敗を返す", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 401 }));

    const result = await checkSupabaseConnection();

    expect(result).toEqual({
      ok: false,
      reason: "API キーが無効です(HTTP 401)",
    });
  });

  test("ヘルスチェックが 503 を返すと、ステータスコードを示して失敗を返す", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 503 }));

    const result = await checkSupabaseConnection();

    expect(result).toEqual({ ok: false, reason: "HTTP 503 が返されました" });
  });

  test("ネットワークエラーが起きると、エラーメッセージを示して失敗を返す", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));

    const result = await checkSupabaseConnection();

    expect(result).toEqual({ ok: false, reason: "fetch failed" });
  });

  test("応答がタイムアウトすると、時間切れとして失敗を返す", async () => {
    fetchMock.mockRejectedValue(
      new DOMException("The operation timed out.", "TimeoutError"),
    );

    const result = await checkSupabaseConnection();

    expect(result).toEqual({
      ok: false,
      reason: "5 秒以内に応答がありませんでした",
    });
  });
});
