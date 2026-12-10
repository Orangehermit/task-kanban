# 判断記録（DECISIONS）

検討したうえで「今は修正・変更しない」と決めた修正・改善案を記録する。
見送った理由と、再検討するきっかけをあわせて残し、同じ議論を繰り返さないようにする。

- 状態が変わったら（対応した・方針を変えた）、該当項目の「状態」を更新する
- 該当箇所はファイル名と関数名で示す（行番号は変わりやすいため書かない）

## 一覧

| ID | 内容 | 状態 | 記録日 |
|---|---|---|---|
| [D-001](#d-001-絞り込み条件を変えると編集中の内容が破棄される) | 絞り込み条件を変えると編集中の内容が破棄される | 見送り（仕様として扱う） | 2026-12-06 |
| [D-002](#d-002-http-で開くとメモを追加できない) | http で開くとメモを追加できない | 見送り | 2026-12-06 |
| [D-003](#d-003-バックアップに失敗すると元データが空で上書きされる) | バックアップに失敗すると元データが空で上書きされる | 見送り | 2026-12-06 |
| [D-004](#d-004-safari-で検索欄のアイコンと入力文字が重なるおそれ) | Safari で検索欄のアイコンと入力文字が重なるおそれ | 見送り（未検証） | 2026-12-06 |
| [D-005](#d-005-絞り込みハイライトのパフォーマンス対策) | 絞り込み・ハイライトのパフォーマンス対策 | 見送り | 2026-12-06 |
| [D-006](#d-006-編集欄のキー操作ctrlcmdenter-で保存esc-でキャンセル) | 編集欄のキー操作（Ctrl/Cmd+Enter で保存、Esc でキャンセル） | 見送り | 2026-12-06 |

いずれも 2026-12-06 のコードレビュー（`/code-review /src`）で挙がった指摘である。

---

## D-001: 絞り込み条件を変えると編集中の内容が破棄される

- **状態**: 見送り（仕様として扱う）
- **該当箇所**: `src/components/MemoItem.jsx`（`isEditing` / `editText`）、`src/App.jsx`（`visibleMemos`）

### 現象
メモの編集中にカテゴリや検索キーワードを変えると、そのメモが条件から外れた時点で `MemoItem` がアンマウントされる。このとき入力途中の内容は警告なしに失われ、条件を戻しても編集前の状態で表示される。

また、編集後の本文が検索キーワードに一致しなくなると、保存した瞬間にそのメモが一覧から消える。

### 検討した案
編集中のメモの ID を `App` で持ち、編集中のメモは絞り込み条件に関係なく表示し続ける。

```jsx
const [editingId, setEditingId] = useState(null)
const matchedIds = new Set(
  filterMemos(memos, { category: selectedCategory, keyword: searchKeyword }).map((m) => m.id),
)
const visibleMemos = memos.filter((m) => m.id === editingId || matchedIds.has(m.id))
```

この案は、CLAUDE.md の「各 `MemoItem` が `isEditing` / `editText` を自身で管理する」という設計を変えることになる。

### 判断と理由
修正しない。絞り込みは「今の条件に一致するメモだけを表示する」機能なので、条件から外れたメモが編集中でも非表示になるのは、バグというより仕様どおりとも言えるため。

### 再検討のきっかけ
- 編集内容が消えて困る、という場面が実際に出てきたとき
- 編集状態を `App` 側で管理する別の理由ができたとき（編集でのカテゴリ変更への対応など）

---

## D-002: http で開くとメモを追加できない

- **状態**: 見送り
- **該当箇所**: `src/App.jsx`（`handleAdd` 内の `crypto.randomUUID()`）

### 現象
`crypto.randomUUID()` は安全なコンテキスト（https、または localhost）でしか使えない。たとえば `vite --host` で起動し、同じ LAN 内のスマホから `http://192.168.x.x:5173` で開くと、この関数が存在しないため、追加ボタンを押すとエラーになる。

`http://localhost` は安全なコンテキストとして扱われるため、通常の開発サーバーでは発生しない。

### 検討した案
使えない環境向けに、代わりの ID 生成を用意する。

```js
const createId = () =>
  crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
```

### 判断と理由
修正しない。`http://` で開く使い方は基本的にしないため。

### 再検討のきっかけ
- LAN 内の別端末（スマホなど）から開発サーバーにアクセスして使うようになったとき
- https ではない環境にデプロイすることになったとき

---

## D-003: バックアップに失敗すると元データが空で上書きされる

- **状態**: 見送り
- **該当箇所**: `src/storage.js`（`loadMemos` / `backupRawMemos`）、`src/App.jsx`（保存用の `useEffect`）

### 現象
保存データが壊れていると、`loadMemos` は元データを `memo-app:memos:backup` に退避してから `[]` を返す。ところが、バックアップの書き込みが失敗すると（容量超過など）、画面を開いた直後の保存処理で元データが `[]` に上書きされ、メモが失われる。

バックアップは元データと同じ大きさの値を別のキーに書くため、失敗するのは保存データが localStorage の容量上限（ブラウザによるが一般に 5MB 程度）の半分近くまで大きい場合に限られる。

### 検討した案
画面を開いた直後の保存を省く。読み込んだ値をそのまま書き戻す意味はない。オブジェクトが同じかどうかで判定するので、開発時の StrictMode で effect が2回動いても正しく判定できる。

```jsx
const initialMemosRef = useRef(memos)
useEffect(() => {
  if (memos === initialMemosRef.current) return
  saveMemos(memos)
}, [memos])
```

### 判断と理由
修正しない。数 MB 規模のメモを書く可能性はきわめて低いため。

### 再検討のきっかけ
- 画像の埋め込みなど、大きなデータを保存する機能を追加するとき
- 保存データの大きさが MB 単位になってきたとき

---

## D-004: Safari で検索欄のアイコンと入力文字が重なるおそれ

- **状態**: 見送り（未検証）
- **該当箇所**: `src/components/SearchBar.jsx`（`type="search"` の `input`）、`src/App.css`（`.search-bar input`）

### 現象
Safari は `type="search"` の入力欄に独自の見た目を当てるため、虫眼鏡アイコン用の左余白（`padding-left: 36px`）が効かず、アイコンと入力文字が重なる場合があると言われている。Safari で実際に確認はしていない。

### 検討した案
normalize.css と同じ対策を入れ、Safari で表示を確かめる。

```css
.search-bar input {
  -webkit-appearance: textfield;
}

.search-bar input::-webkit-search-decoration {
  -webkit-appearance: none;
}
```

### 判断と理由
修正しない。今のところ Safari でこのアプリを使う予定がないため。

### 再検討のきっかけ
- Safari（macOS）で使うことになったとき
- iPhone・iPad で使うことになったとき（iOS では Chrome なども内部は Safari と同じ WebKit で動くため、同じ問題が出る可能性がある）

---

## D-005: 絞り込み・ハイライトのパフォーマンス対策

- **状態**: 見送り
- **該当箇所**: `src/App.jsx`（`visibleMemos`）、`src/memoSearch.js`（`toKeywordPattern`）、`src/components/HighlightedText.jsx`

### 現象
検索欄に1文字入力するたびに、全メモの絞り込みと、メモ1件ごとの正規表現の作成（ハイライト用）が行われる。

### 検討した案
- 検索パターン（正規表現）を `App` で一度だけ作り、`MemoItem` / `HighlightedText` に渡す
- 必要なら `visibleMemos` を `useMemo` でメモ化する

### 判断と理由
今は対策しない。メモが数百件程度までなら体感できる差は出ず、最適化してもコードが複雑になるだけのため。

### 再検討のきっかけ
- メモが数千件規模になったとき
- 検索欄の入力にもたつきを感じるようになったとき

---

## D-006: 編集欄のキー操作（Ctrl/Cmd+Enter で保存、Esc でキャンセル）

- **状態**: 見送り
- **該当箇所**: `src/components/MemoItem.jsx`（編集用の `textarea`）

### 現象
追加フォーム（`MemoForm`）では Ctrl/Cmd+Enter で追加できるが、編集欄にはこのキー操作がなく、保存・キャンセルはボタンでしか行えない。Esc でのキャンセルもできない。

### 検討した案
編集用の `textarea` に `onKeyDown` を追加し、追加フォームと操作をそろえる。

```jsx
const handleKeyDown = (e) => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
    e.preventDefault()
    handleSaveEdit()
  } else if (e.key === 'Escape') {
    handleCancelEdit()
  }
}
```

### 判断と理由
今回は修正しない（対応範囲外として見送り）。

### 再検討のきっかけ
- 編集まわりの機能を手直しするとき（編集でのカテゴリ変更への対応など）
