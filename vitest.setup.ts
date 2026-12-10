import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

// Vitest の globals を無効にしているため、React Testing Library の自動クリーンアップが働かない。
// テストごとに描画した DOM を明示的に破棄する。
afterEach(() => {
  cleanup();
});
