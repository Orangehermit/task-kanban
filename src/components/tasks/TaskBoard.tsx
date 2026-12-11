"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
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
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);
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
  };

  const handleConfirmDelete = async () => {
    if (!deletingTask) return;

    setIsDeleting(true);
    const result = await deleteTask(deletingTask.id);
    setIsDeleting(false);
    setDeletingTask(null);

    if (result.ok) {
      setTasks((current) => current.filter((task) => task.id !== result.value));
    } else {
      setDeleteError(result.error);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
        <TaskForm
          label="タスクを追加"
          submitLabel="追加"
          pendingLabel="追加中…"
          onSubmit={handleCreate}
          resetOnSuccess
        />
      </section>

      {deleteError && (
        <p
          role="alert"
          className="rounded-md bg-red-50 px-4 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300"
        >
          {deleteError}
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-3">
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

      {deletingTask && (
        <ConfirmDialog
          title="タスクを削除しますか?"
          message={`「${deletingTask.title}」を削除します。この操作は取り消せません。`}
          confirmLabel="削除する"
          pendingLabel="削除中…"
          isPending={isDeleting}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeletingTask(null)}
        />
      )}
    </div>
  );
}
