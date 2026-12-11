import { expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import Home from "@/app/page";

// Vitest は async な Server Components を描画できないため、タスクを読み込む部分は差し替える。
// 読み込んだ後のボードの振る舞いは task-board.test.tsx で確認する。
vi.mock("@/components/tasks/TaskBoardLoader", () => ({
  TaskBoardLoader: () => <p>ボード</p>,
}));

test("トップページにアプリ名の見出しが表示される", () => {
  render(<Home />);

  expect(screen.getByRole("heading", { level: 1, name: "タスクカンバン" })).toBeDefined();
});
