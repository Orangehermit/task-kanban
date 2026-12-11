import { unstable_rethrow } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { logTaskError, TASK_COLUMNS, toTask } from "./rows";
import type { Result, Task } from "./types";

/** タスクの一覧を作成日時の昇順で取得する。Server Components から呼ぶ。 */
export async function fetchTasks(): Promise<Result<Task[]>> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("tasks")
      .select(TASK_COLUMNS)
      .order("created_at", { ascending: true });

    if (error) {
      logTaskError("タスクの取得", error);
      return { ok: false, error: "タスクを読み込めませんでした" };
    }
    return { ok: true, value: data.map(toTask) };
  } catch (error) {
    // プリレンダー中の cookies() が投げる Next.js 内部のエラーは握りつぶさずに投げ直す
    unstable_rethrow(error);
    logTaskError("タスクの取得", error);
    return { ok: false, error: "タスクを読み込めませんでした" };
  }
}
