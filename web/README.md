# Tasks WebUI

Issue 管理システムの Web フロントエンド。

## 技術スタック

- React 19
- TypeScript
- Tailwind CSS v4
- Vite

## レスポンシブデザイン戦略

### ブレークポイント

**基本方針: `sm:` (640px) を標準ブレークポイントとして使用**

| ブレークポイント | 幅 | 用途 |
|-----------------|-----|------|
| デフォルト | < 640px | モバイル |
| `sm:` | >= 640px | タブレット・デスクトップ |

### コンポーネント別ガイドライン

#### IssueList (テーブル)
- **640px 未満**: Status はアイコンのみ、Auto バッジ非表示、ヘッダー短縮表示
- **640px 以上**: フル表示

#### IssueDetail
- **640px 未満**: アクションボタンをスタック表示
- **640px 以上**: 横並び表示

#### Header
- **640px 未満**: タイトル短縮、更新ボタンアイコンのみ
- **640px 以上**: フル表示

### 実装例

```tsx
// 基本パターン: モバイルファースト
<div className="px-2 sm:px-4">
  <span className="hidden sm:inline">フルテキスト</span>
  <span className="sm:hidden">短縮</span>
</div>

// 列幅の制御
<th className="w-12 sm:w-24">Status</th>

// フォントサイズ
<td className="text-xs sm:text-sm">...</td>
```

### 注意事項

1. **横スクロール禁止**: テーブルで `overflow-x-auto` + `min-w-[xxx]` は使用しない
2. **table-fixed 使用**: 列幅を固定する場合は `table-fixed` + 各列に幅指定
3. **md: は使用しない**: 一貫性のため `sm:` のみ使用

---

## Vite テンプレート情報

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```
