"use client";

import { useId, useState, type FormEvent, type ReactNode } from "react";
import { LoaderCircleIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { TASK_STATUSES, TASK_STATUS_LABELS, type TaskInput } from "@/lib/tasks/types";
import { isTaskStatus, validateTaskInput } from "@/lib/tasks/validation";

const EMPTY_INPUT: TaskInput = { title: "", description: "", status: "todo" };

type TaskFormProps = {
  /** フォームのアクセシブルな名前(例: 「タスクを追加」) */
  label: string;
  initialValues?: TaskInput;
  submitLabel: string;
  pendingLabel: string;
  /** 送信ボタンの先頭に添えるアイコン(処理中はスピナーに替わる) */
  submitIcon?: ReactNode;
  /** 保存する。失敗したときはエラーメッセージ、成功したときは null を返す。 */
  onSubmit: (input: TaskInput) => Promise<string | null>;
  onCancel?: () => void;
  /** 保存に成功したら入力欄を空に戻す */
  resetOnSuccess?: boolean;
};

/**
 * タスクの追加・編集に使う入力フォーム。
 *
 * 置かれた場所の幅に合わせて並びを変える(広ければタイトルとステータスを横に並べる)。
 */
export function TaskForm({
  label,
  initialValues = EMPTY_INPUT,
  submitLabel,
  pendingLabel,
  submitIcon,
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

  return (
    <form
      aria-label={label}
      onSubmit={handleSubmit}
      noValidate
      className="@container flex flex-col gap-4"
    >
      <div className="grid gap-4 @lg:grid-cols-[minmax(0,1fr)_12rem]">
        <Field>
          <FieldLabel htmlFor={`${id}-title`}>タイトル</FieldLabel>
          <Input
            id={`${id}-title`}
            type="text"
            placeholder="例: 企画書のドラフトを書く"
            autoComplete="off"
            value={values.title}
            onChange={(event) => setValues({ ...values, title: event.target.value })}
            aria-invalid={error !== null}
            aria-describedby={error ? errorId : undefined}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor={`${id}-status`}>ステータス</FieldLabel>
          <NativeSelect
            id={`${id}-status`}
            value={values.status}
            onChange={(event) => {
              const status = event.target.value;
              if (isTaskStatus(status)) setValues({ ...values, status });
            }}
            className="w-full"
          >
            {TASK_STATUSES.map((status) => (
              <NativeSelectOption key={status} value={status}>
                {TASK_STATUS_LABELS[status]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
      </div>
      <Field>
        <FieldLabel htmlFor={`${id}-description`}>説明</FieldLabel>
        <Textarea
          id={`${id}-description`}
          placeholder="詳細やメモ(任意)"
          value={values.description}
          onChange={(event) => setValues({ ...values, description: event.target.value })}
          className="max-h-60"
        />
      </Field>

      {error && <FieldError id={errorId}>{error}</FieldError>}

      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel} disabled={isPending}>
            キャンセル
          </Button>
        )}
        <Button type="submit" disabled={isPending}>
          {isPending ? <LoaderCircleIcon className="animate-spin" /> : submitIcon}
          {isPending ? pendingLabel : submitLabel}
        </Button>
      </div>
    </form>
  );
}
