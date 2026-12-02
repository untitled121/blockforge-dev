# 换成自己的域名（去掉 workbuddy）

## 先说清楚为什么会出现 workbuddy

发布通道给你的是**平台子域**，形如 `xxx-23585.app.workbuddy.host`。
这个子域由平台分配，**无法改名**；从我这边能用的接口看，也没有"绑定自定义域名"的入口。

所以要让域名里不出现 workbuddy，只有两条路：

1. **换一个托管平台**——换成免费子域本身就不含 workbuddy 的（如 `pages.dev`、`github.io`）
2. **买自己的域名**——如在任意平台绑定 `blockforge.cn`

两种都不需要改一行代码。本文档说明怎么操作。

---

## 路线对比

| | 子域显示 | 花钱 | 需要什么 | 备案 | 适合 |
|---|---|---|---|---|---|
| **A. GitHub Pages** | `<你的用户名>.github.io/blockforge` | 0 | GitHub 账号 | 不需要 | 开源项目，顺便当项目主页 ✅ 推荐 |
| **B. Cloudflare Pages** | `blockforge.pages.dev` | 0 | Cloudflare 账号（免信用卡） | 不需要 | 想域名短、纯静态、全球 CDN |
| **C. 自己的域名** | `blockforge.cn` 之类 | 域名 ¥30–80/年 | 域名 + 上面任一平台 | 服务器在境外则不需要 | 长期对外、要专业感 |

三条路都支持绑定自己的域名（路线 C 就是 A/B + 绑定）。

> 备案提醒：域名解析到**中国大陆境内服务器**才需要 ICP 备案。GitHub Pages、Cloudflare Pages 都在境外，不需要备案，但国内访问速度一般。

---

## 路线 A：GitHub Pages（已上线，这是当前使用的方式）

**线上地址：<https://untitled121.github.io/bf-demo/>**

### 为什么要拆成两个仓库

GitHub Free 的 Pages 只对 **public** 仓库开放。如果把源码仓库直接设成 public，任何人都能 `git clone` 拿到全部源码（含 Electron 主进程、构建脚本、测试），这比"网页能被扒 JS"严重得多。

所以把"源码"和"构建产物"分开：

| 仓库 | 可见性 | 内容 | 说明 |
|---|---|---|---|
| `untitled121/blockforge` | **私有** | 全部源码 | 只有你自己能看。仓库设私有后 Pages 会自动下线，因此不再用它发布 |
| `untitled121/bf-demo` | 公开 | 仅 `dist/`（23 个文件） | 只放压缩混淆后的构建产物，**不含任何源码** |

`gh-pages` 分支上的 `app.js` / `blocks/` / `generators/` 都经过 `build/minify.js` 处理：去注释、去空白、局部变量名混淆（`app.js` 24.1 KB → 13.0 KB）。前端代码在浏览器端**不可能真正隐藏**，这一步是提高门槛，不是加密。

### 更新线上内容

```bash
cd blockforge
npm run deploy:demo
```

这条命令串四步：打包 `dist/` → 压缩混淆 → 通过 GitHub API 推到 `bf-demo:gh-pages` → 约 30 秒内 Pages 自动重建。

> 只改源码不改发布逻辑时，`npm run minify` 可以单独重跑（作用于已生成的 `dist/`）。

### 想进一步保密的三条路（按彻底程度排序）

1. **只发桌面端安装包**：Electron 打成 exe，代码在用户本地，公网什么都不放。最彻底，但没法"发个链接就能试"。
2. **生成逻辑后端化**：前端只负责拖积木，把积木树 POST 给服务端换回代码文本。核心算法彻底不在客户端，但要额外维护一个后端。
3. **保持现状**：前端可见但已混淆，源码仓库私有。对"给别人试用"这个场景，通常够用。

### 为什么不用 git push / 为什么没有用 Actions

两个都不是"选择"，而是被环境逼出来的：

1. **git push 走不通**：当前网络下代理只放行 `api.github.com`，到 `github.com` 的 git 传输通道被拦（`CONNECT tunnel failed, 502`）。所以改用 REST API 的 blob → tree → commit → ref 四步，效果与 push 等价。实现见 `build/publish-api.js`。
2. **没有用 GitHub Actions**：提交 `.github/workflows/*.yml` 需要令牌带 `workflow` 权限，而 `gh auth login` 拿到的 OAuth 令牌只有 `repo`、`read:org`、`gist`，推送会被直接拒绝。若你的令牌有 `workflow` 权限，可以把 `docs/pages-workflow.yml` 复制回 `.github/workflows/pages.yml`，改成推送即自动发布。

### 网络正常时的常规做法

如果哪天 `git push` 能用了，直接推 main 即可；`npm run deploy:demo` 仍然可用，两者不冲突（前者推源码到私有仓库，后者只推构建产物到公开仓库，互不影响）。

> 注意：仓库的 `main` 分支最初是通过 API 建立的，与本地 git 历史**不共享祖先**。本地若要和远程对齐，执行：
> `git fetch origin && git reset --hard origin/main`
> 不要直接 `git push`，会被判为非快进（non-fast-forward）而拒绝。

**如果你换了仓库名或账号**：`publish-api.js` 会自动从 `git remote get-url origin` 推断仓库，所以只要改对 origin 就行，脚本不用改。

---

## 路线 B：Cloudflare Pages（最短的子域）

1. 注册 Cloudflare（免费，不需要信用卡）
2. 左侧 **Workers & Pages → Create → Pages → Upload assets**
3. 项目名填 `blockforge` → 子域就是 `blockforge.pages.dev`
4. 把 `blockforge-web.zip` **解压后的内容**拖进去（或直接拖 `dist/` 目录）
5. Deploy

命令行版本（装了 Node 的话更省事）：

```bash
cd blockforge
npx wrangler pages deploy dist --project-name blockforge
```

---

## 路线 C：绑定自己的域名

以 Cloudflare Pages + `blockforge.cn` 为例：

1. 在域名商（阿里云/腾讯云/Namecheap 等）买域名
2. Cloudflare Pages 项目 → **Custom domains → Set up a domain** → 填 `blockforge.cn`
3. 按提示到域名商后台加记录：
   - `CNAME`  `@` → `blockforge.pages.dev`（或用 Cloudflare 给的 CNAME 目标）
   - 若要 `www`，再加一条 `CNAME` `www` → `blockforge.cn`
4. 等 DNS 生效（几分钟到几小时），Cloudflare 自动签发 HTTPS 证书

如果用的是 GitHub Pages：

1. 根目录建 `web-domain.txt`，里面写一行 `blockforge.cn`
2. 重新 `npm run pack:web`（会自动生成 `dist/CNAME`）
3. 推到 GitHub，仓库 **Settings → Pages → Custom domain** 填同一个域名
4. 域名商后台加 `CNAME` 指向 `<用户名>.github.io`

> `pack-web.js` 会自动读取 `web-domain.txt` 生成 `CNAME`，所以域名换的时候只改这一个文件。

---

## 本地先验收

不管走哪条路，发布前先在本地按线上结构跑一遍：

```bash
cd blockforge
npm run serve:web            # 打包 + 起服务
# 浏览器打开 http://127.0.0.1:8901
```

确认这几件事再发布：

- [ ] 顶部提示条正常显示，文字没被截断
- [ ] 左侧出现 10 个积木类别（程序结构 / 硬件 IO / 串口通信 / 网络 WiFi / MQTT 物联网 / 控制 / 逻辑 / 数学 / 文本 / 变量）
- [ ] 中间有默认示例积木，右侧有生成的 C++ 代码
- [ ] 按 F12 看 Console，没有红色报错

---

## 打包产物的两份形态

| 产物 | 用途 |
|---|---|
| `dist/` | 目录形态，适合 GitHub 仓库、Vercel、Netlify 的命令行部署 |
| `blockforge-web.zip` | 压缩包，适合网页端"拖拽上传"的平台（Cloudflare Pages、Netlify Drop） |

两者内容完全一致，只是形态不同。

---

## 和当前 workbuddy 链接的关系

当前链接仍可用，作为临时预览。等新托管跑通、确认没问题之后，再决定要不要停掉旧链接（停掉后旧链接立刻失效）。

**不要同时把两个链接发给不同的人**，否则后面收集到的反馈对不上是哪一版。
