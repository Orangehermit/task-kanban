import { describe, expect, test } from "vitest";
import { validateTaskInput } from "@/lib/tasks/validation";

describe("validateTaskInput", () => {
  test("正しい入力だと、前後の空白を取り除いた値を返す", () => {
    const result = validateTaskInput({
      title: "  買い物  ",
      description: "  牛乳を買う \n",
      status: "in_progress",
    });

    expect(result).toEqual({
      ok: true,
      value: { title: "買い物", description: "牛乳を買う", status: "in_progress" },
    });
  });

  test("説明が空でも有効な入力として扱う", () => {
    const result = validateTaskInput({ title: "掃除", description: "", status: "todo" });

    expect(result).toEqual({
      ok: true,
      value: { title: "掃除", description: "", status: "todo" },
    });
  });

  test("タイトルが空だと、入力を促すエラーを返す", () => {
    const result = validateTaskInput({ title: "", description: "", status: "todo" });

    expect(result).toEqual({ ok: false, error: "タイトルを入力してください" });
  });

  test("タイトルが空白だけだと、入力を促すエラーを返す", () => {
    const result = validateTaskInput({ title: " 　\n", description: "", status: "todo" });

    expect(result).toEqual({ ok: false, error: "タイトルを入力してください" });
  });

  test("タイトルがちょうど100文字だと有効な入力として扱う", () => {
    const title = "あ".repeat(100);

    const result = validateTaskInput({ title, description: "", status: "todo" });

    expect(result).toEqual({ ok: true, value: { title, description: "", status: "todo" } });
  });

  test("タイトルが101文字だと、文字数超過のエラーを返す", () => {
    const result = validateTaskInput({
      title: "あ".repeat(101),
      description: "",
      status: "todo",
    });

    expect(result).toEqual({
      ok: false,
      error: "タイトルは100文字以内で入力してください",
    });
  });

  test("絵文字はサロゲートペアでも1文字として数える", () => {
    const title = "😀".repeat(100);

    const result = validateTaskInput({ title, description: "", status: "todo" });

    expect(result.ok).toBe(true);
  });

  test("説明がちょうど1000文字だと有効な入力として扱う", () => {
    const description = "a".repeat(1000);

    const result = validateTaskInput({ title: "t", description, status: "done" });

    expect(result).toEqual({ ok: true, value: { title: "t", description, status: "done" } });
  });

  test("説明が1001文字だと、文字数超過のエラーを返す", () => {
    const result = validateTaskInput({
      title: "t",
      description: "a".repeat(1001),
      status: "todo",
    });

    expect(result).toEqual({
      ok: false,
      error: "説明は1000文字以内で入力してください",
    });
  });

  test("定義されていないステータスだと、エラーを返す", () => {
    const result = validateTaskInput({ title: "t", description: "", status: "archived" });

    expect(result).toEqual({ ok: false, error: "ステータスが正しくありません" });
  });

  test.each([null, undefined, "文字列", { title: 1, description: "", status: "todo" }])(
    "オブジェクトの形が正しくない入力(%o)だと、エラーを返す",
    (input) => {
      const result = validateTaskInput(input);

      expect(result).toEqual({ ok: false, error: "入力内容が正しくありません" });
    },
  );
});
