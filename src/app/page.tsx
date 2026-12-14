import { Suspense } from "react";
import { SquareKanbanIcon } from "lucide-react";
import { TaskBoardLoader } from "@/components/tasks/TaskBoardLoader";
import { TaskBoardSkeleton } from "@/components/tasks/TaskBoardSkeleton";

export default function Home() {
  return (
    <>
      <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-6xl items-center gap-3 px-4 py-4">
          <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <SquareKanbanIcon aria-hidden="true" className="size-5" />
          </div>
          <div>
            <h1 className="font-heading text-lg leading-tight font-semibold tracking-tight">
              タスクカンバン
            </h1>
            <p className="text-xs text-muted-foreground">Todo / In Progress / Done でタスクを管理</p>
          </div>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8">
        {/* タスクはリクエストごとに読み込むため、ヘッダーを先に返してボードはストリーミングする */}
        <Suspense fallback={<TaskBoardSkeleton />}>
          <TaskBoardLoader />
        </Suspense>
      </main>
    </>
  );
}
