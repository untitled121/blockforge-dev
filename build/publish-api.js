#!/usr/bin/env node
/**
 * 通过 GitHub REST API 上传目录到指定分支（不依赖 git push）
 *
 * 为什么需要这个脚本：
 *   部分网络环境下代理只放行 api.github.com，到 github.com 的 git 传输通道被拦
 *   （报 CONNECT tunnel failed / 502），git push 直接失败。而 REST API 可达，
 *   于是用 Git Data API 的 blob → tree → commit → ref 四步完成上传，效果等价于 push。
 *
 * 用法：
 *   node build/publish-api.js --dir dist --branch gh-pages
 *   node build/publish-api.js --dir . --branch main --exclude node_modules,dist
 *
 * 参数：
 *   --dir      要上传的目录（默认 dist）
 *   --branch   目标分支（默认 gh-pages）
 *   --repo     owner/name，省略时从 git remote origin 推断
 *   --exclude  逗号分隔的排除项（相对路径前缀）
 *   --message  提交信息
 *
 * 环境变量：
 *   GH_BIN     gh 可执行文件路径，默认 gh
 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');

const GH = process.env.GH_BIN || 'gh';
const ROOT = path.join(__dirname, '..');

function arg(name, def) {
  const i = process.argv.indexOf('--' + name);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : def;
}

const DIR = path.resolve(arg('dir', path.join(ROOT, 'dist')));
const BRANCH = arg('branch', 'gh-pages');
const MESSAGE = arg('message', '发布在线体验版');
const EXCLUDE = (arg('exclude', '') || '').split(',').filter(Boolean);

/* ---------- gh api ---------- */

function api(method, endpoint, body) {
  const tmp = path.join(os.tmpdir(), 'gh-api-' + process.pid + '-' + Date.now() + '.json');
  const args = ['api', '--method', method, endpoint];
  if (body !== undefined) {
    fs.writeFileSync(tmp, JSON.stringify(body), 'utf8');
    args.push('--input', tmp);
  }
  try {
    const out = execFileSync(GH, args, { encoding: 'utf8', maxBuffer: 128 * 1024 * 1024 });
    return out.trim() ? JSON.parse(out) : {};
  } finally {
    if (body !== undefined) fs.rmSync(tmp, { force: true });
  }
}

/* ---------- 仓库名 ---------- */

function detectRepo() {
  const url = execFileSync('git', ['remote', 'get-url', 'origin'], { cwd: ROOT, encoding: 'utf8' }).trim();
  const m = url.match(/github\.com[:/]+([^/]+)\/([^/.]+)(?:\.git)?\/?$/);
  if (!m) throw new Error('无法从 origin 推断仓库：' + url);
  return m[1] + '/' + m[2];
}

const REPO = arg('repo', null) || detectRepo();

/* ---------- 收集文件 ---------- */

function walk(dir, base, acc) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    const rel = path.relative(base, full).split(path.sep).join('/');
    if (EXCLUDE.some((x) => rel === x || rel.startsWith(x + '/'))) continue;
    if (e.isSymbolicLink()) continue;
    if (e.isDirectory()) walk(full, base, acc);
    else acc.push({ full, rel });
  }
  return acc;
}

if (!fs.existsSync(DIR)) {
  console.error('✗ 目录不存在：' + DIR);
  process.exit(1);
}

const files = walk(DIR, DIR, []);
if (!files.length) {
  console.error('✗ 目录为空：' + DIR);
  process.exit(1);
}
console.log('上传 ' + files.length + ' 个文件 → ' + REPO + ':' + BRANCH);

/* ---------- 1. blob ---------- */

const tree = [];
let done = 0;
for (const f of files) {
  const content = fs.readFileSync(f.full).toString('base64');
  const blob = api('POST', '/repos/' + REPO + '/git/blobs', { content, encoding: 'base64' });
  tree.push({ path: f.rel, mode: '100644', type: 'blob', sha: blob.sha });
  done++;
  if (done % 10 === 0 || done === files.length) process.stdout.write('\r  blob ' + done + '/' + files.length);
}
process.stdout.write('\n');

/* ---------- 2. tree ---------- */

const newTree = api('POST', '/repos/' + REPO + '/git/trees', { tree });
console.log('  tree   ' + newTree.sha.slice(0, 8));

/* ---------- 3. commit ---------- */

let parents = [];
try {
  const ref = api('GET', '/repos/' + REPO + '/git/ref/heads/' + BRANCH);
  parents = [ref.object.sha];
  console.log('  接在   ' + ref.object.sha.slice(0, 8) + ' 之后');
} catch (e) {
  console.log('  首次提交（分支不存在）');
}

const commit = api('POST', '/repos/' + REPO + '/git/commits', {
  message: MESSAGE,
  tree: newTree.sha,
  parents
});
console.log('  commit ' + commit.sha.slice(0, 8));

/* ---------- 4. ref ---------- */

try {
  api('POST', '/repos/' + REPO + '/git/refs', { ref: 'refs/heads/' + BRANCH, sha: commit.sha });
} catch (e) {
  api('PATCH', '/repos/' + REPO + '/git/refs/heads/' + BRANCH, { sha: commit.sha, force: true });
}
console.log('✓ 已更新分支 ' + BRANCH);
