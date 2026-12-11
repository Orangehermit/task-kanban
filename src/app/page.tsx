import { Suspense } from "react";
import { TaskBoardLoader } from "@/components/tasks/TaskBoardLoader";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8">
      <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
        タスクカンバン
      </h1>
      {/* タスクはリクエストごとに読み込むため、見出しを先に返してボードはストリーミングする */}
      <Suspense fallback={<p className="text-sm text-zinc-500">読み込み中…</p>}>
        <TaskBoardLoader />
      </Suspense>
    </main>
  );
}
