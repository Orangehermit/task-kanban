"use client";

import { useState } from "react";
import type { Task, TaskInput } from "@/lib/tasks/types";
import { TaskForm } from "./TaskForm";

type TaskCardProps = {
  task: Task;
  /** タスクを更新する。失敗したときはエラーメッセージ、成功したときは null を返す。 */
  onUpdate: (id: string, input: TaskInput) => Promise<string | null>;
  onRequestDelete: (task: Task) => void;
};

/** カンバンの1枚のカード。表示と編集を切り替える。 */
export function TaskCard({ task, onUpdate, onRequestDelete }: TaskCardProps) {
  const [isEditing, setIsEditing] = useState(false);

  if (isEditing) {
    return (
      <div className="rounded-lg border border-blue-300 bg-white p-3 shadow-sm dark:border-blue-700 dark:bg-zinc-900">
        <TaskForm
          label={`${task.title}を編集`}
          initialValues={{
            title: task.title,
            description: task.description,
            status: task.status,
          }}
          submitLabel="保存"
          pendingLabel="保存中…"
          onSubmit={async (input) => {
            const error = await onUpdate(task.id, input);
            if (error === null) setIsEditing(false);
            return error;
          }}
          onCancel={() => setIsEditing(false)}
        />
      </div>
    );
  }

  return (
    <article className="rounded-lg border border-zinc-200 bg-white p-3 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <h3 className="break-words font-medium text-zinc-900 dark:text-zinc-100">{task.title}</h3>
      {task.description && (
        <p className="mt-1 whitespace-pre-wrap break-words text-sm text-zinc-600 dark:text-zinc-400">
          {task.description}
        </p>
      )}
      <div className="mt-3 flex justify-end gap-1">
        <button
          type="button"
          aria-label={`${task.title}を編集`}
          onClick={() => setIsEditing(true)}
          className="rounded-md px-2 py-1 text-xs text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          編集
        </button>
        <button
          type="button"
          aria-label={`${task.title}を削除`}
          onClick={() => onRequestDelete(task)}
          className="rounded-md px-2 py-1 text-xs text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950"
        >
          削除
        </button>
      </div>
    </article>
  );
}
