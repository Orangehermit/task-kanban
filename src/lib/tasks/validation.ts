import {
  DESCRIPTION_MAX_LENGTH,
  TASK_STATUSES,
  TITLE_MAX_LENGTH,
  type Result,
  type TaskInput,
  type TaskStatus,
} from "./types";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isTaskStatus(value: unknown): value is TaskStatus {
  return TASK_STATUSES.some((status) => status === value);
}

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

/**
 * タスクの入力を検証し、前後の空白を取り除いた値を返す。
 *
 * Server Action は画面を経由せずに呼ばれることもあるため、型を信用せず `unknown` として受け取る。
 * 文字数はデータベースの `char_length` と合わせ、コードポイント単位(絵文字も1文字)で数える。
 */
export function validateTaskInput(input: unknown): Result<TaskInput> {
  if (
    typeof input !== "object" ||
    input === null ||
    !("title" in input) ||
    !("description" in input) ||
    !("status" in input) ||
    typeof input.title !== "string" ||
    typeof input.description !== "string"
  ) {
    return { ok: false, error: "入力内容が正しくありません" };
  }

  const title = input.title.trim();
  const description = input.description.trim();

  if (title === "") {
    return { ok: false, error: "タイトルを入力してください" };
  }
  if (countChars(title) > TITLE_MAX_LENGTH) {
    return {
      ok: false,
      error: `タイトルは${TITLE_MAX_LENGTH}文字以内で入力してください`,
    };
  }
  if (countChars(description) > DESCRIPTION_MAX_LENGTH) {
    return {
      ok: false,
      error: `説明は${DESCRIPTION_MAX_LENGTH}文字以内で入力してください`,
    };
  }
  if (!isTaskStatus(input.status)) {
    return { ok: false, error: "ステータスが正しくありません" };
  }

  return { ok: true, value: { title, description, status: input.status } };
}

function countChars(text: string): number {
  return [...text].length;
}
