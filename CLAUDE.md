# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 概要

- `task-kanban` はタスク管理用のカンバンアプリ
- Next.js 16.5(App Router、Turbopack)、React 19.3、TypeScript、Tailwind CSS 4、Supabase で構築する
- パッケージマネージャーは npm
- 実装済み: タスクの一覧表示(Todo / In Progress / Done の3列)・追加・編集(ステータスの変更を含む)・削除(確認ダイアログあり)
- 未実装: 認証、ドラッグ&ドロップでの移動、列の中での並び替え、E2E テスト

## Next.js 公式のエージェント向け指示

`next dev` が自動生成・更新する `AGENTS.md` を読み込む。手で編集せず、`next dev` が書き換えたらそのままコミットに含める。

@AGENTS.md

## 技術スタック

- `next.config.ts` で次の機能を有効にしている
  - `cacheComponents`: データ取得はデフォルトで動的。キャッシュしたい関数・コンポーネント・ページに `"use cache"` を付ける。静的なシェルを先に返し、動的な部分をストリーミングするのが既定の動作。route segment config の `runtime` は使えない
  - `partialPrefetching`: `cacheComponents` と組で設定する。外すと警告が出る
  - `reactCompiler`: `useMemo` / `useCallback` による手動メモ化は原則不要
- Tailwind CSS 4 は PostCSS ではなく、Turbopack のローダー(`@tailwindcss/turbopack`。`next.config.ts` の `turbopack.rules`)で処理している。`postcss.config.*` は無い。テーマのトークンは `src/app/globals.css` の `@theme inline` で定義する
- UI コンポーネントは shadcn/ui(スタイル `base-nova`、プリミティブは Base UI、アイコンは lucide。設定は `components.json`)
  - 追加は `npx shadcn@latest add <名前>`。`src/components/ui/` に生成される。クラス名の結合は `cn`(`@/lib/utils`。実体は shadcn 公式の `cn` パッケージ)
  - 画面はすべて shadcn のコンポーネントで組んでいる。生の `<button>`・`<input>` や `zinc-*` などの固定色ではなく、`ui/` の部品とテーマのトークン(`bg-muted`・`text-muted-foreground` など)を使う
  - ステータスの選択は `NativeSelect`(ネイティブの `<select>`)にしている。Base UI の `Select` は `fireEvent.change` で操作できず、テストの書き方が変わるため
  - `ui/` の生成ファイルは手で編集しない(更新は `npx shadcn@latest add <名前> --overwrite`)。見た目の調整は使う側の `className` で行う
  - ダークモードは `.dark` クラスではなく OS の設定(`prefers-color-scheme`)に連動させている。CLI が `globals.css` に `@custom-variant dark` や `.dark { ... }` を書き足したら、`@media (prefers-color-scheme: dark)` の形に直す
- Supabase は `@supabase/supabase-js` と `@supabase/ssr` で接続する
  - 環境変数は `NEXT_PUBLIC_SUPABASE_URL` と `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`(キー名は `.env.example`、値は `.env.local`)。キーは新形式の publishable key(`sb_publishable_...`)
  - クライアントは `src/lib/supabase/` の `createClient` を使う。サーバー側(Server Components・Server Actions・Route Handlers)は `server.ts`、Client Components は `client.ts`。どちらも `Database` 型を渡してあり、クエリの結果に型が付く
  - `src/instrumentation.ts` の `register` がサーバー起動時に `/auth/v1/health` へ問い合わせ、接続結果を `[Supabase]` で始まるログで出す。publishable key は `GET /rest/v1/` では 401 になるため、接続確認にはこのエンドポイントを使う
  - 認証(Proxy によるセッション更新)はまだ入れていない
- テストは Vitest 5 + React Testing Library + jsdom。Vitest 5 と jsdom 31 は Node.js 24.15 以上が必要

## データベース

Supabase プロジェクト `task-kanban` の `public` スキーマに `tasks` テーブルが1つある。

| 列 | 型 | 制約・既定値 |
|---|---|---|
| `id` | uuid | 主キー。`gen_random_uuid()` |
| `title` | text | 前後の空白を除いて 1〜100 文字 |
| `description` | text | 1000 文字以内。既定値は空文字 |
| `status` | text | `todo` / `in_progress` / `done` のいずれか。既定値は `todo` |
| `created_at` | timestamptz | `now()`。一覧はこの列の昇順で並べる |
| `updated_at` | timestamptz | トリガー `set_updated_at` が更新時に自動で書き換える |

- RLS は有効だが、認証が無いため anon / authenticated の両方に全件の CRUD を許可している。認証を入れたら `user_id` 列を追加し、本人の行だけに絞るポリシーへ置き換える
- 文字数の上限とステータスの種類は、DB の CHECK 制約と `src/lib/tasks/types.ts` の定数(`TITLE_MAX_LENGTH`・`DESCRIPTION_MAX_LENGTH`・`TASK_STATUSES`・`TASK_STATUS_LABELS`)の両方にある。変えるときは両方をそろえる
- 文字数はコードポイント単位で数える(DB の `char_length` と同じ。絵文字も1文字)。JavaScript の `length` や `<input maxLength>` は UTF-16 単位なので使わない
- `status` は enum 型ではなく text + CHECK 制約にしている

### スキーマを変える手順

Supabase CLI は使わず、Supabase MCP で行う。

1. `list_tables` で現在の構造を確かめる
2. `apply_migration` で DDL を適用する
3. `list_migrations` で付いたバージョンを確かめ、同じ SQL を `supabase/migrations/<バージョン>_<名前>.sql` に保存する
4. `generate_typescript_types` の結果で `src/lib/supabase/database.types.ts` を上書きする(手で編集しない)
5. `get_advisors` で security と performance の指摘が無いか確かめる

## タスク機能の構成

- 一覧: `src/app/page.tsx` は見出しだけの静的なシェルを返し、`<Suspense>` の中の `TaskBoardLoader`(async Server Component)が `fetchTasks` で一覧を取得して、`TaskBoard`(Client Component)に初期値として渡す
- 追加・編集・削除: `TaskBoard` が `src/lib/tasks/actions.ts` の Server Actions を呼び、成功したら戻り値のタスクで自身の `useState` を書き換えて即座に反映する。`refresh()` や `revalidatePath()` は呼んでいない(ページは毎リクエスト DB から取得するので、再読み込みすれば最新になる)
- Server Action は画面を経由せず直接 POST でも呼べるため、引数は型を信用せず `validateTaskInput`・`isUuid` で必ず検証する
- 取得・Server Action は例外を投げず `Result<T>`(`{ ok: true, value }` / `{ ok: false, error }`)を返す。失敗の詳細は `logTaskError` でサーバーのログ(`console.error`)に出し、画面には短い日本語のメッセージだけを返す
- 入力フォーム(`TaskForm`)は追加と編集で共用する。`noValidate` を付け、`required` などのブラウザの検証は使わず `validateTaskInput` でエラーを出す
- 削除の確認は `src/components/ConfirmDialog.tsx`。shadcn/ui の `AlertDialog`(Base UI。ネイティブの `<dialog>` ではないので jsdom でも動く)を包み、`open` で開閉する。閉じるアニメーションの間もタスク名を出すため、`TaskBoard` は対象のタスクと開閉の状態を別々に持つ
  - 開いたときのフォーカスは `initialFocus` でキャンセルボタンに置く。Base UI は描画の直後に非同期でフォーカスを移すので、テストでは `waitFor` で待つ
- 読み込み中は `TaskBoardSkeleton`(ボードの形のスケルトン)を `<Suspense>` の fallback に出す

### Cache Components との組み合わせ

- `server.ts` の `createClient` は内部で `cookies()` を呼ぶため、`"use cache"` の中では使えない。これを使う Server Component は `<Suspense>` の内側に置く
- Server Component から呼ぶ処理で Supabase の呼び出しを `try/catch` で囲むときは、catch の先頭で `unstable_rethrow(error)`(`next/navigation`)を呼ぶ。プリレンダー中に `cookies()` が投げる Next.js 内部のエラーを握りつぶすと、`next build` でエラーログが出る(`src/lib/tasks/queries.ts` を参照)

## ディレクトリ構成

- `src/app/`: App Router のルート。パスエイリアス `@/*` は `src/*` を指す
- `src/components/`: 画面の部品。`tasks/` はカンバン(ボード・列・カード・フォーム・読み込み・スケルトン)、`ui/` は shadcn/ui が生成した部品、直下は汎用の部品(`ConfirmDialog`)
- `src/lib/tasks/`: タスクの型と定数(`types.ts`)、入力検証(`validation.ts`)、行の変換とログ(`rows.ts`)、取得(`queries.ts`)、Server Actions(`actions.ts`)
- `src/lib/supabase/`: Supabase の環境変数の読み取り、クライアント生成、接続確認、生成した型定義(`database.types.ts`)
- `src/instrumentation.ts`: サーバー起動時に一度だけ実行される処理(Supabase の接続確認)。変更を確かめるときはサーバーを再起動する
- `supabase/migrations/`: Supabase MCP で適用したマイグレーションの控え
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
- `@testing-library/jest-dom` と `@testing-library/user-event` は入れていない。`toBeInTheDocument()` などのマッチャーは使えず、操作は `fireEvent` で行う
- tsconfig のパスは Vite 標準の `resolve.tsconfigPaths` で解決している。`vite-tsconfig-paths` は Vite 8 で非推奨の警告が出るので使わない
- Vitest は `.env.local` の `NEXT_PUBLIC_*` を読み込まない。テストから実際の Supabase につながることはない
- Vitest は `async` な Server Components を描画できず、App Router のナビゲーションも動かない。こうした部分は E2E テストで確認する(E2E ツールは未導入)。ページのテストでは async なコンポーネントを `vi.mock` で差し替える(`__tests__/page.test.tsx`)

### モックの境界

外部依存だけをモックする。このプロジェクトでは次のように切り分けている。

- サーバー側(取得・Server Actions): ファイル先頭に `// @vitest-environment node` を書く。`fetch` を `vi.stubGlobal` で差し替えて PostgREST の応答を返し、supabase-js 自体は本物を動かす。`cookies()` はリクエストの外では呼べないので、`next/headers` を `vi.mock` で空の Cookie ストアにする(`__tests__/task-actions.test.ts`)
- 画面(Client Components): ブラウザから見ると Server Action はサーバーへの通信なので、`@/lib/tasks/actions` を `vi.mock` で差し替える(`__tests__/task-board.test.tsx`)
- 環境変数は `vi.stubEnv` で与え、`afterEach` で `vi.unstubAllEnvs()` / `vi.unstubAllGlobals()` を呼ぶ

## リポジトリの決まり

- `.archive/` はユーザーの個人ファイル(プロンプト履歴など)。編集もコミットもしない
- `.gitignore` は `# ====== ↑↑↑ Claude` の行より上が Claude の編集範囲。`# ====== ↓↓↓ User` 以下はユーザーが管理する

## コーディング規約

@.claude/rules/coding-rules.md

## テストルール

@.claude/rules/test-rules.md

## MCP活用ルール

- NEXT.js・Supabase・Vitestなどの最新仕様は、Context7 MCPを使って公式ドキュメントを確認すること
