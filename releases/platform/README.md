# releases/platform

奇趣工坊桌面客户端的 **electron-builder 输出目录**（与源代码目录分离）。

## 目录

```
releases/platform/
├── README.md
└── dist/                    # npm run dist 生成（已写入 .gitignore）
    ├── 奇趣工坊 Setup x.y.z.exe
    ├── 奇趣工坊 Setup x.y.z.exe.blockmap
    └── win-unpacked/        # 未打包目录，用于本地调试
```

## 构建命令

```powershell
npm run setup:toolchain
npm run dist
```

前置条件见仓库根目录 `scripts/verify-dist-prereqs.js`（内置 Python、firmware 镜像等）。

安装包默认路径：

`releases/platform/dist/奇趣工坊 Setup <package.json version>.exe`

## 成品发布仓库

团队成品仓库：[github.com/chocochato0713/FightClaw](https://github.com/chocochato0713/FightClaw)

将安装包与 `manifest.json` 放入：

`releases/platform/v<version>/`

版本目录与字段说明见 FightClaw 内 `releases/platform/README.md`。