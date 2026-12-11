import { fetchTasks } from "@/lib/tasks/queries";
import { TaskBoard } from "./TaskBoard";

/** タスクを読み込んでボードを表示する Server Component。`<Suspense>` の中で使う。 */
export async function TaskBoardLoader() {
  const result = await fetchTasks();

  if (!result.ok) {
    return (
      <p
        role="alert"
        className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300"
      >
        {result.error}。時間をおいてページを再読み込みしてください。
      </p>
    );
  }

  return <TaskBoard initialTasks={result.value} />;
}
