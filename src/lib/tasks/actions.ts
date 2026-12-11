"use server";

import { createClient } from "@/lib/supabase/server";
import { logTaskError, TASK_COLUMNS, toTask } from "./rows";
import type { Result, Task, TaskInput } from "./types";
import { isUuid, validateTaskInput } from "./validation";

// Server Action は画面を経由せず直接 POST で呼ばれることもあるため、引数は必ずサーバー側で検証する。
// 画面への反映は、Client Component が戻り値で自分の状態を更新して行う。

const NOT_FOUND_MESSAGE = "タスクが見つかりません。すでに削除された可能性があります";
const INVALID_ID_MESSAGE = "タスクの指定が正しくありません";

/** タスクを追加し、作成されたタスクを返す。 */
export async function createTask(input: TaskInput): Promise<Result<Task>> {
  const validated = validateTaskInput(input);
  if (!validated.ok) return validated;

  const failure = { ok: false, error: "タスクを追加できませんでした" } as const;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("tasks")
      .insert(validated.value)
      .select(TASK_COLUMNS)
      .single();

    if (error) {
      logTaskError("タスクの追加", error);
      return failure;
    }
    return { ok: true, value: toTask(data) };
  } catch (error) {
    logTaskError("タスクの追加", error);
    return failure;
  }
}

/** 指定した ID のタスクを書き換え、更新後のタスクを返す。 */
export async function updateTask(id: string, input: TaskInput): Promise<Result<Task>> {
  if (!isUuid(id)) return { ok: false, error: INVALID_ID_MESSAGE };
  const validated = validateTaskInput(input);
  if (!validated.ok) return validated;

  const failure = { ok: false, error: "タスクを更新できませんでした" } as const;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("tasks")
      .update(validated.value)
      .eq("id", id)
      .select(TASK_COLUMNS)
      .maybeSingle();

    if (error) {
      logTaskError("タスクの更新", error);
      return failure;
    }
    if (!data) return { ok: false, error: NOT_FOUND_MESSAGE };
    return { ok: true, value: toTask(data) };
  } catch (error) {
    logTaskError("タスクの更新", error);
    return failure;
  }
}

/** 指定した ID のタスクを削除し、削除したタスクの ID を返す。 */
export async function deleteTask(id: string): Promise<Result<string>> {
  if (!isUuid(id)) return { ok: false, error: INVALID_ID_MESSAGE };

  const failure = { ok: false, error: "タスクを削除できませんでした" } as const;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("tasks")
      .delete()
      .eq("id", id)
      .select("id");

    if (error) {
      logTaskError("タスクの削除", error);
      return failure;
    }
    if (data.length === 0) return { ok: false, error: NOT_FOUND_MESSAGE };
    return { ok: true, value: id };
  } catch (error) {
    logTaskError("タスクの削除", error);
    return failure;
  }
}
