import { afterEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { TaskBoard } from "@/components/tasks/TaskBoard";
import { createTask, deleteTask, updateTask } from "@/lib/tasks/actions";
import type { Task } from "@/lib/tasks/types";

// Server Action はブラウザからはサーバーへの通信になるため、モックに置き換える
vi.mock("@/lib/tasks/actions", () => ({
  createTask: vi.fn(),
  updateTask: vi.fn(),
  deleteTask: vi.fn(),
}));

afterEach(() => {
  vi.resetAllMocks();
});

function makeTask(overrides: Partial<Task>): Task {
  return {
    id: "00000000-0000-4000-8000-000000000000",
    title: "タスク",
    description: "",
    status: "todo",
    createdAt: "2026-12-11T00:00:00+00:00",
    ...overrides,
  };
}

const SHOPPING = makeTask({
  id: "11111111-1111-4111-8111-111111111111",
  title: "買い物",
  description: "牛乳を買う",
  status: "todo",
});
const REPORT = makeTask({
  id: "22222222-2222-4222-8222-222222222222",
  title: "レポート作成",
  status: "in_progress",
});
const CLEANING = makeTask({
  id: "33333333-3333-4333-8333-333333333333",
  title: "掃除",
  status: "done",
});

function column(name: "Todo" | "In Progress" | "Done") {
  return screen.getByRole("region", { name });
}

function addForm() {
  return screen.getByRole("form", { name: "タスクを追加" });
}

/** 解決するタイミングをテストから制御できる Promise を作る。 */
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

describe("一覧表示", () => {
  test("タスクがステータスごとの列に表示される", () => {
    render(<TaskBoard initialTasks={[SHOPPING, REPORT, CLEANING]} />);

    expect(within(column("Todo")).getByRole("heading", { name: "買い物" })).toBeDefined();
    expect(within(column("Todo")).getByText("牛乳を買う")).toBeDefined();
    expect(
      within(column("In Progress")).getByRole("heading", { name: "レポート作成" }),
    ).toBeDefined();
    expect(within(column("Done")).getByRole("heading", { name: "掃除" })).toBeDefined();
  });

  test("各列にその列のタスクの件数が表示される", () => {
    render(<TaskBoard initialTasks={[SHOPPING, REPORT, CLEANING]} />);

    expect(within(column("Todo")).getByText("1件")).toBeDefined();
    expect(within(column("In Progress")).getByText("1件")).toBeDefined();
    expect(within(column("Done")).getByText("1件")).toBeDefined();
  });

  test("タスクが0件の列には、タスクが無いことを示すメッセージが表示される", () => {
    render(<TaskBoard initialTasks={[SHOPPING]} />);

    expect(within(column("Todo")).queryByText("タスクはありません")).toBeNull();
    expect(within(column("In Progress")).getByText("タスクはありません")).toBeDefined();
    expect(within(column("Done")).getByText("タスクはありません")).toBeDefined();
  });
});

describe("追加", () => {
  test("タイトルと説明を入力して追加すると、Todo 列にすぐ表示され、入力欄が空に戻る", async () => {
    const created = makeTask({
      id: "44444444-4444-4444-8444-444444444444",
      title: "洗濯",
      description: "シーツも洗う",
    });
    vi.mocked(createTask).mockResolvedValue({ ok: true, value: created });
    render(<TaskBoard initialTasks={[SHOPPING]} />);

    const form = addForm();
    fireEvent.change(within(form).getByLabelText("タイトル"), { target: { value: "洗濯" } });
    fireEvent.change(within(form).getByLabelText("説明"), {
      target: { value: "シーツも洗う" },
    });
    fireEvent.click(within(form).getByRole("button", { name: "追加" }));

    expect(
      await within(column("Todo")).findByRole("heading", { name: "洗濯" }),
    ).toBeDefined();
    expect(createTask).toHaveBeenCalledWith({
      title: "洗濯",
      description: "シーツも洗う",
      status: "todo",
    });
    expect(within(form).getByLabelText<HTMLInputElement>("タイトル").value).toBe("");
    expect(within(form).getByLabelText<HTMLTextAreaElement>("説明").value).toBe("");
  });

  test("ステータスを選んで追加すると、選んだステータスの列に表示される", async () => {
    const created = makeTask({
      id: "44444444-4444-4444-8444-444444444444",
      title: "請求書の確認",
      status: "in_progress",
    });
    vi.mocked(createTask).mockResolvedValue({ ok: true, value: created });
    render(<TaskBoard initialTasks={[]} />);

    const form = addForm();
    fireEvent.change(within(form).getByLabelText("タイトル"), {
      target: { value: "請求書の確認" },
    });
    fireEvent.change(within(form).getByLabelText("ステータス"), {
      target: { value: "in_progress" },
    });
    fireEvent.click(within(form).getByRole("button", { name: "追加" }));

    expect(
      await within(column("In Progress")).findByRole("heading", { name: "請求書の確認" }),
    ).toBeDefined();
    expect(createTask).toHaveBeenCalledWith({
      title: "請求書の確認",
      description: "",
      status: "in_progress",
    });
  });

  test("タイトルが空のまま追加すると、エラーを表示し、保存しない", () => {
    render(<TaskBoard initialTasks={[]} />);

    const form = addForm();
    fireEvent.change(within(form).getByLabelText("タイトル"), { target: { value: "   " } });
    fireEvent.click(within(form).getByRole("button", { name: "追加" }));

    expect(within(form).getByRole("alert").textContent).toBe("タイトルを入力してください");
    expect(createTask).not.toHaveBeenCalled();
  });

  test("タイトルが101文字だと、エラーを表示し、保存しない", () => {
    render(<TaskBoard initialTasks={[]} />);

    const form = addForm();
    fireEvent.change(within(form).getByLabelText("タイトル"), {
      target: { value: "あ".repeat(101) },
    });
    fireEvent.click(within(form).getByRole("button", { name: "追加" }));

    expect(within(form).getByRole("alert").textContent).toBe(
      "タイトルは100文字以内で入力してください",
    );
    expect(createTask).not.toHaveBeenCalled();
  });

  test("保存に失敗すると、エラーを表示し、入力内容を残したまま一覧は変わらない", async () => {
    vi.mocked(createTask).mockResolvedValue({
      ok: false,
      error: "タスクを追加できませんでした",
    });
    render(<TaskBoard initialTasks={[]} />);

    const form = addForm();
    fireEvent.change(within(form).getByLabelText("タイトル"), { target: { value: "洗濯" } });
    fireEvent.click(within(form).getByRole("button", { name: "追加" }));

    expect((await within(form).findByRole("alert")).textContent).toBe(
      "タスクを追加できませんでした",
    );
    expect(within(form).getByLabelText<HTMLInputElement>("タイトル").value).toBe("洗濯");
    expect(within(column("Todo")).getByText("タスクはありません")).toBeDefined();
  });

  test("エラーの表示後に正しく追加し直すと、エラーが消える", async () => {
    vi.mocked(createTask).mockResolvedValue({
      ok: true,
      value: makeTask({ title: "洗濯" }),
    });
    render(<TaskBoard initialTasks={[]} />);

    const form = addForm();
    fireEvent.click(within(form).getByRole("button", { name: "追加" }));
    expect(within(form).getByRole("alert")).toBeDefined();

    fireEvent.change(within(form).getByLabelText("タイトル"), { target: { value: "洗濯" } });
    fireEvent.click(within(form).getByRole("button", { name: "追加" }));

    await within(column("Todo")).findByRole("heading", { name: "洗濯" });
    expect(within(form).queryByRole("alert")).toBeNull();
  });

  test("保存が終わるまでは追加ボタンが押せず、二重に送信されない", async () => {
    const pending = deferred<Awaited<ReturnType<typeof createTask>>>();
    vi.mocked(createTask).mockReturnValue(pending.promise);
    render(<TaskBoard initialTasks={[]} />);

    const form = addForm();
    fireEvent.change(within(form).getByLabelText("タイトル"), { target: { value: "洗濯" } });
    fireEvent.click(within(form).getByRole("button", { name: "追加" }));

    const button = await within(form).findByRole<HTMLButtonElement>("button", {
      name: "追加中…",
    });
    expect(button.disabled).toBe(true);
    fireEvent.click(button);
    expect(createTask).toHaveBeenCalledTimes(1);

    pending.resolve({ ok: true, value: makeTask({ title: "洗濯" }) });
    await within(column("Todo")).findByRole("heading", { name: "洗濯" });
    expect(
      within(form).getByRole<HTMLButtonElement>("button", { name: "追加" }).disabled,
    ).toBe(false);
  });
});

describe("編集", () => {
  test("編集ボタンを押すと、現在の値が入った編集フォームが表示される", () => {
    render(<TaskBoard initialTasks={[SHOPPING]} />);

    fireEvent.click(screen.getByRole("button", { name: "買い物を編集" }));

    const form = screen.getByRole("form", { name: "買い物を編集" });
    expect(within(form).getByLabelText<HTMLInputElement>("タイトル").value).toBe("買い物");
    expect(within(form).getByLabelText<HTMLTextAreaElement>("説明").value).toBe(
      "牛乳を買う",
    );
    expect(within(form).getByLabelText<HTMLSelectElement>("ステータス").value).toBe("todo");
  });

  test("タイトルとステータスを変えて保存すると、変更後の列に新しいタイトルですぐ表示される", async () => {
    vi.mocked(updateTask).mockResolvedValue({
      ok: true,
      value: { ...SHOPPING, title: "買い出し", status: "done" },
    });
    render(<TaskBoard initialTasks={[SHOPPING, CLEANING]} />);

    fireEvent.click(screen.getByRole("button", { name: "買い物を編集" }));
    const form = screen.getByRole("form", { name: "買い物を編集" });
    fireEvent.change(within(form).getByLabelText("タイトル"), {
      target: { value: "買い出し" },
    });
    fireEvent.change(within(form).getByLabelText("ステータス"), {
      target: { value: "done" },
    });
    fireEvent.click(within(form).getByRole("button", { name: "保存" }));

    expect(
      await within(column("Done")).findByRole("heading", { name: "買い出し" }),
    ).toBeDefined();
    expect(updateTask).toHaveBeenCalledWith(SHOPPING.id, {
      title: "買い出し",
      description: "牛乳を買う",
      status: "done",
    });
    expect(within(column("Todo")).queryByRole("heading", { name: "買い物" })).toBeNull();
    expect(screen.queryByRole("form", { name: "買い物を編集" })).toBeNull();
  });

  test("Done のタスクを Todo に戻すと、Todo 列に移動する", async () => {
    vi.mocked(updateTask).mockResolvedValue({
      ok: true,
      value: { ...CLEANING, status: "todo" },
    });
    render(<TaskBoard initialTasks={[CLEANING]} />);

    fireEvent.click(screen.getByRole("button", { name: "掃除を編集" }));
    const form = screen.getByRole("form", { name: "掃除を編集" });
    fireEvent.change(within(form).getByLabelText("ステータス"), {
      target: { value: "todo" },
    });
    fireEvent.click(within(form).getByRole("button", { name: "保存" }));

    expect(
      await within(column("Todo")).findByRole("heading", { name: "掃除" }),
    ).toBeDefined();
    expect(within(column("Done")).getByText("タスクはありません")).toBeDefined();
  });

  test("キャンセルすると、変更を破棄して元の表示に戻る", () => {
    render(<TaskBoard initialTasks={[SHOPPING]} />);

    fireEvent.click(screen.getByRole("button", { name: "買い物を編集" }));
    const form = screen.getByRole("form", { name: "買い物を編集" });
    fireEvent.change(within(form).getByLabelText("タイトル"), {
      target: { value: "買い出し" },
    });
    fireEvent.click(within(form).getByRole("button", { name: "キャンセル" }));

    expect(screen.queryByRole("form", { name: "買い物を編集" })).toBeNull();
    expect(within(column("Todo")).getByRole("heading", { name: "買い物" })).toBeDefined();
    expect(updateTask).not.toHaveBeenCalled();

    // もう一度開くと、破棄した変更ではなく元の値が入っている
    fireEvent.click(screen.getByRole("button", { name: "買い物を編集" }));
    expect(
      within(screen.getByRole("form", { name: "買い物を編集" })).getByLabelText<HTMLInputElement>(
        "タイトル",
      ).value,
    ).toBe("買い物");
  });

  test("タイトルを空にして保存すると、エラーを表示し、保存しない", () => {
    render(<TaskBoard initialTasks={[SHOPPING]} />);

    fireEvent.click(screen.getByRole("button", { name: "買い物を編集" }));
    const form = screen.getByRole("form", { name: "買い物を編集" });
    fireEvent.change(within(form).getByLabelText("タイトル"), { target: { value: "" } });
    fireEvent.click(within(form).getByRole("button", { name: "保存" }));

    expect(within(form).getByRole("alert").textContent).toBe("タイトルを入力してください");
    expect(updateTask).not.toHaveBeenCalled();
  });

  test("保存に失敗すると、エラーを表示し、編集フォームを開いたまま元のタスクは変わらない", async () => {
    vi.mocked(updateTask).mockResolvedValue({
      ok: false,
      error: "タスクを更新できませんでした",
    });
    render(<TaskBoard initialTasks={[SHOPPING]} />);

    fireEvent.click(screen.getByRole("button", { name: "買い物を編集" }));
    const form = screen.getByRole("form", { name: "買い物を編集" });
    fireEvent.change(within(form).getByLabelText("ステータス"), {
      target: { value: "done" },
    });
    fireEvent.click(within(form).getByRole("button", { name: "保存" }));

    expect((await within(form).findByRole("alert")).textContent).toBe(
      "タスクを更新できませんでした",
    );
    expect(within(column("Todo")).getByRole("form", { name: "買い物を編集" })).toBeDefined();
    expect(within(column("Done")).getByText("タスクはありません")).toBeDefined();
  });
});

describe("削除", () => {
  test("削除ボタンを押すと、対象のタスク名を示した確認ダイアログが表示され、まだ削除されない", () => {
    render(<TaskBoard initialTasks={[SHOPPING]} />);

    fireEvent.click(screen.getByRole("button", { name: "買い物を削除" }));

    const dialog = screen.getByRole("alertdialog", { name: "タスクを削除しますか?" });
    expect(within(dialog).getByText("「買い物」を削除します。この操作は取り消せません。"))
      .toBeDefined();
    expect(deleteTask).not.toHaveBeenCalled();
  });

  test("確認ダイアログを開くと、誤操作を防ぐためキャンセルボタンにフォーカスが移る", async () => {
    render(<TaskBoard initialTasks={[SHOPPING]} />);

    fireEvent.click(screen.getByRole("button", { name: "買い物を削除" }));

    // ダイアログ(Base UI)は描画の直後にフォーカスを移すため、移るまで待つ
    const dialog = screen.getByRole("alertdialog");
    await waitFor(() => {
      expect(document.activeElement).toBe(
        within(dialog).getByRole("button", { name: "キャンセル" }),
      );
    });
  });

  test("確認ダイアログで削除すると、タスクが一覧からすぐ消え、ダイアログが閉じる", async () => {
    vi.mocked(deleteTask).mockResolvedValue({ ok: true, value: SHOPPING.id });
    render(<TaskBoard initialTasks={[SHOPPING, REPORT]} />);

    fireEvent.click(screen.getByRole("button", { name: "買い物を削除" }));
    fireEvent.click(
      within(screen.getByRole("alertdialog")).getByRole("button", { name: "削除する" }),
    );

    await waitFor(() => {
      expect(screen.queryByRole("heading", { name: "買い物" })).toBeNull();
    });
    expect(deleteTask).toHaveBeenCalledWith(SHOPPING.id);
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(
      within(column("In Progress")).getByRole("heading", { name: "レポート作成" }),
    ).toBeDefined();
  });

  test("確認ダイアログでキャンセルすると、削除せずにダイアログが閉じる", () => {
    render(<TaskBoard initialTasks={[SHOPPING]} />);

    fireEvent.click(screen.getByRole("button", { name: "買い物を削除" }));
    fireEvent.click(
      within(screen.getByRole("alertdialog")).getByRole("button", { name: "キャンセル" }),
    );

    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(within(column("Todo")).getByRole("heading", { name: "買い物" })).toBeDefined();
    expect(deleteTask).not.toHaveBeenCalled();
  });

  test("確認ダイアログで Escape キーを押すと、削除せずにダイアログが閉じる", () => {
    render(<TaskBoard initialTasks={[SHOPPING]} />);

    fireEvent.click(screen.getByRole("button", { name: "買い物を削除" }));
    fireEvent.keyDown(screen.getByRole("alertdialog"), { key: "Escape" });

    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(deleteTask).not.toHaveBeenCalled();
  });

  test("削除に失敗すると、エラーを表示し、タスクは一覧に残る", async () => {
    vi.mocked(deleteTask).mockResolvedValue({
      ok: false,
      error: "タスクを削除できませんでした",
    });
    render(<TaskBoard initialTasks={[SHOPPING]} />);

    fireEvent.click(screen.getByRole("button", { name: "買い物を削除" }));
    fireEvent.click(
      within(screen.getByRole("alertdialog")).getByRole("button", { name: "削除する" }),
    );

    expect((await screen.findByRole("alert")).textContent).toBe(
      "タスクを削除できませんでした",
    );
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(within(column("Todo")).getByRole("heading", { name: "買い物" })).toBeDefined();
  });

  test("削除の処理中は、確認ダイアログのボタンが押せない", async () => {
    const pending = deferred<Awaited<ReturnType<typeof deleteTask>>>();
    vi.mocked(deleteTask).mockReturnValue(pending.promise);
    render(<TaskBoard initialTasks={[SHOPPING]} />);

    fireEvent.click(screen.getByRole("button", { name: "買い物を削除" }));
    const dialog = screen.getByRole("alertdialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "削除する" }));

    const confirmButton = await within(dialog).findByRole<HTMLButtonElement>("button", {
      name: "削除中…",
    });
    expect(confirmButton.disabled).toBe(true);
    expect(
      within(dialog).getByRole<HTMLButtonElement>("button", { name: "キャンセル" }).disabled,
    ).toBe(true);

    pending.resolve({ ok: true, value: SHOPPING.id });
    await waitFor(() => {
      expect(screen.queryByRole("alertdialog")).toBeNull();
    });
  });
});
