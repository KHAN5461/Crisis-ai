## 2023-10-27 - Icon-Only Buttons Missing ARIA Labels
**Learning:** Found an icon-only `<button>` for "Search" in `src/components/Header.tsx` lacking an `aria-label`, making it inaccessible to screen readers.
**Action:** Added `aria-label="Search"` to ensure screen readers correctly interpret the button's action. Will look out for similar icon-only buttons in the UI.
