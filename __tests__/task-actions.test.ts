// @vitest-environment node
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { createTask, deleteTask, updateTask } from "@/lib/tasks/actions";
import { fetchTasks } from "@/lib/tasks/queries";

// cookies() はリクエストの中でしか呼べないため、空の Cookie ストアに置き換える
vi.mock("next/headers", () => ({
  cookies: async () => ({ getAll: () => [], set: () => {} }),
}));

const SUPABASE_URL = "https://example-project.supabase.co";
const TASK_ID = "6f1c2f4e-9b1a-4c3d-8e2f-1a2b3c4d5e6f";

const TASK_ROW = {
  id: TASK_ID,
  title: "買い物",
  description: "牛乳を買う",
  status: "todo",
  created_at: "2026-12-11T00:00:00+00:00",
  updated_at: "2026-12-11T00:00:00+00:00",
};

const TASK = {
  id: TASK_ID,
  title: "買い物",
  description: "牛乳を買う",
  status: "todo",
  createdAt: "2026-12-11T00:00:00+00:00",
};

const fetchMock = vi.fn<typeof fetch>();

/**
 * Supabase(PostgREST)の応答を返すように fetch を設定する。
 * 1行だけを求めるリクエスト(.single())にはオブジェクト、それ以外には配列で返す。
 */
function respondWithRows(rows: object[], status = 200) {
  fetchMock.mockImplementation(async (input, init) => {
    const request = new Request(input, init);
    const wantsObject = request.headers
      .get("Accept")
      ?.includes("application/vnd.pgrst.object+json");
    const body = wantsObject ? rows[0] : rows;
    return Response.json(body, { status });
  });
}

function respondWithError(status: number) {
  fetchMock.mockResolvedValue(
    Response.json(
      { code: "23514", message: "check constraint violated", details: null, hint: null },
      { status },
    ),
  );
}

/** n 回目(0 始まり)に送られたリクエストを取り出す。 */
function sentRequest(index = 0): Request {
  const [input, init] = fetchMock.mock.calls[index];
  return new Request(input, init);
}

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", SUPABASE_URL);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  vi.stubGlobal("fetch", fetchMock);
  // 失敗時のサーバーログはテスト出力に出さない
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  fetchMock.mockReset();
});

describe("fetchTasks", () => {
  test("取得に成功すると、作成日時の昇順で並べたタスクの一覧を返す", async () => {
    respondWithRows([TASK_ROW]);

    const result = await fetchTasks();

    expect(result).toEqual({ ok: true, value: [TASK] });
    const url = new URL(sentRequest().url);
    expect(url.pathname).toBe("/rest/v1/tasks");
    expect(url.searchParams.get("order")).toBe("created_at.asc");
  });

  test("タスクが1件も無いと、空の一覧を返す", async () => {
    respondWithRows([]);

    const result = await fetchTasks();

    expect(result).toEqual({ ok: true, value: [] });
  });

  test("Supabase がエラーを返すと、読み込み失敗のメッセージを返す", async () => {
    respondWithError(500);

    const result = await fetchTasks();

    expect(result).toEqual({ ok: false, error: "タスクを読み込めませんでした" });
  });

  test("環境変数が未設定だと、例外を投げずに読み込み失敗のメッセージを返す", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");

    const result = await fetchTasks();

    expect(result).toEqual({ ok: false, error: "タスクを読み込めませんでした" });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("createTask", () => {
  test("追加に成功すると、前後の空白を除いた値を保存し、作成されたタスクを返す", async () => {
    respondWithRows([TASK_ROW], 201);

    const result = await createTask({
      title: "  買い物 ",
      description: "牛乳を買う ",
      status: "todo",
    });

    expect(result).toEqual({ ok: true, value: TASK });
    const request = sentRequest();
    expect(request.method).toBe("POST");
    expect(new URL(request.url).pathname).toBe("/rest/v1/tasks");
    expect(await request.json()).toEqual({
      title: "買い物",
      description: "牛乳を買う",
      status: "todo",
    });
  });

  test("タイトルが空だと、Supabase に問い合わせずにエラーを返す", async () => {
    const result = await createTask({ title: " ", description: "", status: "todo" });

    expect(result).toEqual({ ok: false, error: "タイトルを入力してください" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("Supabase がエラーを返すと、追加失敗のメッセージを返す", async () => {
    respondWithError(400);

    const result = await createTask({ title: "買い物", description: "", status: "todo" });

    expect(result).toEqual({ ok: false, error: "タスクを追加できませんでした" });
  });

  test("通信に失敗すると、追加失敗のメッセージを返す", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));

    const result = await createTask({ title: "買い物", description: "", status: "todo" });

    expect(result).toEqual({ ok: false, error: "タスクを追加できませんでした" });
  });
});

describe("updateTask", () => {
  test("更新に成功すると、指定した ID のタスクを書き換え、更新後のタスクを返す", async () => {
    respondWithRows([{ ...TASK_ROW, title: "買い出し", status: "done" }]);

    const result = await updateTask(TASK_ID, {
      title: "買い出し",
      description: "牛乳を買う",
      status: "done",
    });

    expect(result).toEqual({
      ok: true,
      value: { ...TASK, title: "買い出し", status: "done" },
    });
    const request = sentRequest();
    expect(request.method).toBe("PATCH");
    expect(new URL(request.url).searchParams.get("id")).toBe(`eq.${TASK_ID}`);
    expect(await request.json()).toEqual({
      title: "買い出し",
      description: "牛乳を買う",
      status: "done",
    });
  });

  test("対象のタスクが存在しないと、見つからない旨のメッセージを返す", async () => {
    respondWithRows([]);

    const result = await updateTask(TASK_ID, {
      title: "買い出し",
      description: "",
      status: "done",
    });

    expect(result).toEqual({
      ok: false,
      error: "タスクが見つかりません。すでに削除された可能性があります",
    });
  });

  test("ID が UUID の形式でないと、Supabase に問い合わせずにエラーを返す", async () => {
    const result = await updateTask("not-a-uuid", {
      title: "買い出し",
      description: "",
      status: "done",
    });

    expect(result).toEqual({ ok: false, error: "タスクの指定が正しくありません" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("入力が不正だと、Supabase に問い合わせずにエラーを返す", async () => {
    const result = await updateTask(TASK_ID, {
      title: "あ".repeat(101),
      description: "",
      status: "done",
    });

    expect(result).toEqual({
      ok: false,
      error: "タイトルは100文字以内で入力してください",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("Supabase がエラーを返すと、更新失敗のメッセージを返す", async () => {
    respondWithError(500);

    const result = await updateTask(TASK_ID, {
      title: "買い出し",
      description: "",
      status: "done",
    });

    expect(result).toEqual({ ok: false, error: "タスクを更新できませんでした" });
  });
});

describe("deleteTask", () => {
  test("削除に成功すると、指定した ID のタスクを削除し、成功を返す", async () => {
    respondWithRows([{ id: TASK_ID }]);

    const result = await deleteTask(TASK_ID);

    expect(result).toEqual({ ok: true, value: TASK_ID });
    const request = sentRequest();
    expect(request.method).toBe("DELETE");
    expect(new URL(request.url).searchParams.get("id")).toBe(`eq.${TASK_ID}`);
  });

  test("対象のタスクが存在しないと、見つからない旨のメッセージを返す", async () => {
    respondWithRows([]);

    const result = await deleteTask(TASK_ID);

    expect(result).toEqual({
      ok: false,
      error: "タスクが見つかりません。すでに削除された可能性があります",
    });
  });

  test("ID が UUID の形式でないと、Supabase に問い合わせずにエラーを返す", async () => {
    const result = await deleteTask("1; drop table tasks");

    expect(result).toEqual({ ok: false, error: "タスクの指定が正しくありません" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("Supabase がエラーを返すと、削除失敗のメッセージを返す", async () => {
    respondWithError(500);

    const result = await deleteTask(TASK_ID);

    expect(result).toEqual({ ok: false, error: "タスクを削除できませんでした" });
  });
});
