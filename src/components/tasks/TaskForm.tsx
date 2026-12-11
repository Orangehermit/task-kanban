"use client";

import { useId, useState, type FormEvent } from "react";
import { TASK_STATUSES, TASK_STATUS_LABELS, type TaskInput } from "@/lib/tasks/types";
import { isTaskStatus, validateTaskInput } from "@/lib/tasks/validation";

const EMPTY_INPUT: TaskInput = { title: "", description: "", status: "todo" };

type TaskFormProps = {
  /** フォームのアクセシブルな名前(例: 「タスクを追加」) */
  label: string;
  initialValues?: TaskInput;
  submitLabel: string;
  pendingLabel: string;
  /** 保存する。失敗したときはエラーメッセージ、成功したときは null を返す。 */
  onSubmit: (input: TaskInput) => Promise<string | null>;
  onCancel?: () => void;
  /** 保存に成功したら入力欄を空に戻す */
  resetOnSuccess?: boolean;
};

/** タスクの追加・編集に使う入力フォーム。 */
export function TaskForm({
  label,
  initialValues = EMPTY_INPUT,
  submitLabel,
  pendingLabel,
  onSubmit,
  onCancel,
  resetOnSuccess = false,
}: TaskFormProps) {
  const [values, setValues] = useState(initialValues);
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);
  const id = useId();
  const errorId = `${id}-error`;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isPending) return;

    const validated = validateTaskInput(values);
    if (!validated.ok) {
      setError(validated.error);
      return;
    }

    setIsPending(true);
    const submitError = await onSubmit(validated.value);
    setIsPending(false);
    setError(submitError);
    if (submitError === null && resetOnSuccess) {
      setValues(EMPTY_INPUT);
    }
  };

  const inputClassName =
    "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100";

  return (
    <form aria-label={label} onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-title`} className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
          タイトル
        </label>
        <input
          id={`${id}-title`}
          type="text"
          value={values.title}
          onChange={(event) => setValues({ ...values, title: event.target.value })}
          aria-invalid={error !== null}
          aria-describedby={error ? errorId : undefined}
          className={inputClassName}
        />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-description`} className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
          説明
        </label>
        <textarea
          id={`${id}-description`}
          value={values.description}
          onChange={(event) => setValues({ ...values, description: event.target.value })}
          rows={2}
          className={inputClassName}
        />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-status`} className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
          ステータス
        </label>
        <select
          id={`${id}-status`}
          value={values.status}
          onChange={(event) => {
            const status = event.target.value;
            if (isTaskStatus(status)) setValues({ ...values, status });
          }}
          className={inputClassName}
        >
          {TASK_STATUSES.map((status) => (
            <option key={status} value={status}>
              {TASK_STATUS_LABELS[status]}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <p id={errorId} role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      <div className="flex justify-end gap-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={isPending}
            className="rounded-md px-3 py-1.5 text-sm text-zinc-700 hover:bg-zinc-100 disabled:opacity-50 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            キャンセル
          </button>
        )}
        <button
          type="submit"
          disabled={isPending}
          className="rounded-md bg-blue-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? pendingLabel : submitLabel}
        </button>
      </div>
    </form>
  );
}
