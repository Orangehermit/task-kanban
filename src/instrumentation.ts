/**
 * Next.js のサーバー起動時に一度だけ呼ばれる。
 * Supabase への接続状況をコンソールに表示する。
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const { checkSupabaseConnection } = await import("@/lib/supabase/connection");
  const result = await checkSupabaseConnection();

  if (result.ok) {
    console.info(`[Supabase] 接続に成功しました(${result.host})`);
  } else {
    console.error(`[Supabase] 接続に失敗しました: ${result.reason}`);
  }
}
