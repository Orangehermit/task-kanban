/** タスクのステータス。並び順はカンバンの列の順番を表す。 */
export const TASK_STATUSES = ["todo", "in_progress", "done"] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "Todo",
  in_progress: "In Progress",
  done: "Done",
};

export const TITLE_MAX_LENGTH = 100;
export const DESCRIPTION_MAX_LENGTH = 1000;

export type Task = {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  createdAt: string;
};

/** タスクの追加・編集で入力する値。 */
export type TaskInput = {
  title: string;
  description: string;
  status: TaskStatus;
};

/** Server Action などの結果。例外を投げず、失敗はメッセージで返す。 */
export type Result<T> = { ok: true; value: T } | { ok: false; error: string };
