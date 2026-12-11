# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 概要

- `task-kanban` はタスク管理用のカンバンアプリ

- ステータス管理（Todo / In Progress / Done）ができる

- Next.js 16.5(App Router、Turbopack)、React 19.3、TypeScript、Tailwind CSS 4、Supabaseで構築する 
- パッケージマネージャーは npm
- タスクの CRUD(一覧表示・追加・編集・削除)を実装済み。ドラッグ&ドロップでの移動や認証はまだ無い

## Next.js 公式のエージェント向け指示

`next dev` が自動生成・更新する `AGENTS.md` を読み込む。手で編集せず、`next dev` が書き換えたらそのままコミットに含める。

@AGENTS.md

## 技術スタック

- `next.config.ts` で次の機能を有効にしている
  - `cacheComponents`: データ取得はデフォルトで動的。キャッシュしたい関数・コンポーネント・ページに `"use cache"` を付ける。静的なシェルを先に返し、動的な部分をストリーミングするのが既定の動作。route segment config の `runtime` は使えない
  - `partialPrefetching`: `cacheComponents` と組で設定する。外すと警告が出る
  - `reactCompiler`: `useMemo` / `useCallback` による手動メモ化は原則不要
- Tailwind CSS 4 は PostCSS ではなく、Turbopack のローダー(`@tailwindcss/turbopack`。`next.config.ts` の `turbopack.rules`)で処理している。`postcss.config.*` は無い。テーマのトークンは `src/app/globals.css` の `@theme inline` で定義する
- Supabase は `@supabase/supabase-js` と `@supabase/ssr` で接続する
  - 環境変数は `NEXT_PUBLIC_SUPABASE_URL` と `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`(キー名は `.env.example`、値は `.env.local`)。キーは新形式の publishable key(`sb_publishable_...`)
  - クライアントは `src/lib/supabase/` の `createClient` を使う。サーバー側(Server Components・Server Actions・Route Handlers)は `server.ts`、Client Components は `client.ts`
  - `src/instrumentation.ts` の `register` がサーバー起動時に `/auth/v1/health` へ問い合わせ、接続結果を `[Supabase]` で始まるログで出す。publishable key は `GET /rest/v1/` では 401 になるため、接続確認にはこのエンドポイントを使う
  - 認証(Proxy によるセッション更新)はまだ入れていない。そのため `tasks` テーブルの RLS は anon にも全件の CRUD を許可している。認証を入れたら `user_id` 列を追加し、本人の行だけに絞るポリシーへ置き換える
- テストは Vitest 5 + React Testing Library + jsdom。Vitest 5 と jsdom 31 は Node.js 24.15 以上が必要

## ディレクトリ構成

- `src/app/`: App Router のルート。パスエイリアス `@/*` は `src/*` を指す
- `src/lib/supabase/`: Supabase の環境変数の読み取り、クライアント生成、接続確認。`database.types.ts` は Supabase MCP の `generate_typescript_types` で生成した型で、スキーマを変えたら再生成する
- `src/lib/tasks/`: タスクの型・入力検証・取得(`queries.ts`)・Server Actions(`actions.ts`)。Server Action は例外を投げず `Result` 型で結果を返す
- `src/components/tasks/`: カンバンの画面。`TaskBoardLoader`(Server Component)が一覧を取得し、`TaskBoard`(Client Component)が Server Action の戻り値で自身の状態を更新して即座に反映する
- `supabase/migrations/`: Supabase MCP の `apply_migration` で適用したマイグレーションの控え。ファイル名のバージョンは `list_migrations` の値に合わせる
- `src/instrumentation.ts`: サーバー起動時に一度だけ実行される処理(Supabase の接続確認)。変更を確かめるときはサーバーを再起動する
- `__tests__/`: テストファイル(リポジトリ直下)。テスト対象は `@/` 経由で import する
- `next-env.d.ts` と `.next/types/`: Next.js が生成する型定義で、どちらも Git 管理外。`LayoutProps` などのグローバル型は `.next/types/routes.d.ts` にある

## 開発コマンド

```bash
npm run dev                              # 開発サーバー(http://localhost:3000)
npm run build                            # 本番ビルド
npm run start                            # ビルド結果を起動
npm run lint                             # ESLint(eslint-config-next の core-web-vitals + typescript)
npm test                                 # Vitest をウォッチモードで起動
npm run test:run                         # 全テストを1回だけ実行
npx vitest run __tests__/page.test.tsx   # 1ファイルだけ実行
npx vitest run -t "見出し"                # テスト名で絞り込んで実行
npx next typegen && npx tsc --noEmit     # 型チェック
```

型チェック用の npm スクリプトは無い。クローン直後は生成済みの型定義が無いため、先に `next typegen`(または `dev` / `build`)を実行してから `tsc` を走らせる。

## テスト

- Vitest の globals は無効。`test` / `expect` / `vi` などは `vitest` から明示的に import する
- globals が無効だと React Testing Library の自動クリーンアップが働かないため、`vitest.setup.ts` で `afterEach(cleanup)` を実行している
- `@testing-library/jest-dom` は入れていないので、`toBeInTheDocument()` などのマッチャーは使えない
- tsconfig のパスは Vite 標準の `resolve.tsconfigPaths` で解決している。`vite-tsconfig-paths` は Vite 8 で非推奨の警告が出るので使わない
- Vitest は `async` な Server Components を描画できず、App Router のナビゲーションも動かない。こうした部分は E2E テストで確認する(E2E ツールは未導入)

## リポジトリの決まり

- `.archive/` はユーザーの個人ファイル(プロンプト履歴など)。編集もコミットもしない
- `.gitignore` は `# ====== ↑↑↑ Claude` の行より上が Claude の編集範囲。`# ====== ↓↓↓ User` 以下はユーザーが管理する

## コーディング規約

@.claude/rules/coding-rules.md

## テストルール

@.claude/rules/test-rules.md

## MCP活用ルール

- NEXT.js・Supabase・Vitestなどの最新仕様は、Context7 MCPを使って公式ドキュメントを確認すること
