"use client";

import { useState } from "react";
import { CircleAlertIcon, PlusIcon } from "lucide-react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createTask, deleteTask, updateTask } from "@/lib/tasks/actions";
import { TASK_STATUSES, type Task, type TaskInput } from "@/lib/tasks/types";
import { TaskColumn } from "./TaskColumn";
import { TaskForm } from "./TaskForm";

type TaskBoardProps = {
  initialTasks: Task[];
};

/**
 * カンバンのボード。タスクの一覧を状態として持ち、追加・編集・削除の結果をすぐ反映する。
 *
 * 保存は Server Action で行い、成功したら戻り値のタスクで状態を書き換える。
 */
export function TaskBoard({ initialTasks }: TaskBoardProps) {
  const [tasks, setTasks] = useState(initialTasks);
  // 閉じるアニメーションの間もタスク名を表示し続けるため、対象のタスクと開閉を別に持つ
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleCreate = async (input: TaskInput): Promise<string | null> => {
    const result = await createTask(input);
    if (!result.ok) return result.error;

    setTasks((current) => [...current, result.value]);
    return null;
  };

  const handleUpdate = async (id: string, input: TaskInput): Promise<string | null> => {
    const result = await updateTask(id, input);
    if (!result.ok) return result.error;

    setTasks((current) => current.map((task) => (task.id === id ? result.value : task)));
    return null;
  };

  const handleRequestDelete = (task: Task) => {
    setDeleteError(null);
    setDeletingTask(task);
    setIsConfirmOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingTask) return;

    setIsDeleting(true);
    const result = await deleteTask(deletingTask.id);
    setIsDeleting(false);
    setIsConfirmOpen(false);

    if (result.ok) {
      setTasks((current) => current.filter((task) => task.id !== result.value));
    } else {
      setDeleteError(result.error);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>新しいタスク</CardTitle>
          <CardDescription>タイトルを入力して、ボードにタスクを追加します。</CardDescription>
        </CardHeader>
        <CardContent>
          <TaskForm
            label="タスクを追加"
            submitLabel="追加"
            pendingLabel="追加中…"
            submitIcon={<PlusIcon />}
            onSubmit={handleCreate}
            resetOnSuccess
          />
        </CardContent>
      </Card>

      {deleteError && (
        <Alert variant="destructive">
          <CircleAlertIcon />
          <AlertTitle>{deleteError}</AlertTitle>
        </Alert>
      )}

      <div className="grid items-start gap-4 md:grid-cols-3">
        {TASK_STATUSES.map((status) => (
          <TaskColumn
            key={status}
            status={status}
            tasks={tasks.filter((task) => task.status === status)}
            onUpdate={handleUpdate}
            onRequestDelete={handleRequestDelete}
          />
        ))}
      </div>

      <ConfirmDialog
        open={isConfirmOpen}
        title="タスクを削除しますか?"
        message={`「${deletingTask?.title ?? ""}」を削除します。この操作は取り消せません。`}
        confirmLabel="削除する"
        pendingLabel="削除中…"
        isPending={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setIsConfirmOpen(false)}
      />
    </div>
  );
}
