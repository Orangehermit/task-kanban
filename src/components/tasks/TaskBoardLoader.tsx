import { CircleAlertIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { fetchTasks } from "@/lib/tasks/queries";
import { TaskBoard } from "./TaskBoard";

/** タスクを読み込んでボードを表示する Server Component。`<Suspense>` の中で使う。 */
export async function TaskBoardLoader() {
  const result = await fetchTasks();

  if (!result.ok) {
    return (
      <Alert variant="destructive">
        <CircleAlertIcon />
        <AlertTitle>{result.error}</AlertTitle>
        <AlertDescription>時間をおいてページを再読み込みしてください。</AlertDescription>
      </Alert>
    );
  }

  return <TaskBoard initialTasks={result.value} />;
}
