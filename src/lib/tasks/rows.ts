import type { Tables } from "@/lib/supabase/database.types";
import type { Task } from "./types";
import { isTaskStatus } from "./validation";

/** 画面で使う列だけを取得する。 */
export const TASK_COLUMNS = "id, title, description, status, created_at";

type TaskRow = Pick<
  Tables<"tasks">,
  "id" | "title" | "description" | "status" | "created_at"
>;

/** データベースの行を画面で使う形に変換する。 */
export function toTask(row: TaskRow): Task {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    // status 列は CHECK 制約で3種類に限っているため、ほかの値は入らない
    status: isTaskStatus(row.status) ? row.status : "todo",
    createdAt: row.created_at,
  };
}

/** サーバー側で失敗の詳細をログに残す。画面には利用者向けの短いメッセージだけを返す。 */
export function logTaskError(operation: string, error: unknown): void {
  console.error(`[tasks] ${operation}に失敗しました`, error);
}
