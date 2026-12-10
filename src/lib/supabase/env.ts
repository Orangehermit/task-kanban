export type SupabaseEnv = {
  url: string;
  publishableKey: string;
};

/**
 * Supabase の接続先を環境変数から読み取る。未設定(空文字を含む)の変数があれば例外を投げる。
 *
 * ブラウザ向けのバンドルでも値が埋め込まれるよう、`process.env.NEXT_PUBLIC_*` は
 * 変数名をそのまま書いて参照する。
 */
export function getSupabaseEnv(): SupabaseEnv {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  const missingNames = [
    !url && "NEXT_PUBLIC_SUPABASE_URL",
    !publishableKey && "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  ].filter((name): name is string => typeof name === "string");

  if (!url || !publishableKey) {
    throw new Error(`環境変数が設定されていません: ${missingNames.join(", ")}`);
  }

  return { url, publishableKey };
}
