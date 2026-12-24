# 测试与自检

- **`unit/`** — Node 单元测试（`node test/unit/<name>.test.mjs` 或 `npm run test:sync`）
- **根目录 `*.html`** — 浏览器自检页，需先 `python -m http.server 8899`，再打开 `http://127.0.0.1:8899/test/<file>.html`
- **`stubs/`、`arduino-stub.h`** — `g++ -fsyntax-only` 用编译桩
- **`smoke-app/`** — Electron 冒烟：`npx electron test/smoke-app`

完整清单与验证顺序见 [docs/testing.md](../docs/testing.md)。