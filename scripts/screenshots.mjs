import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const shotDir = path.join(root, "docs", "screenshots");
const checkDir = path.join(root, "docs", "checks");
const tmpRoot = path.join(os.tmpdir(), "clawhunt-2624-shots");
const STATUSES = [
  { name: "drafting", file: "quote-drafting.png", label: "草稿", watermark: true },
  { name: "pending_review", file: "quote-pending-review.png", label: "待复核", watermark: true },
  { name: "approved", file: "quote-approved.png", label: "已审批", watermark: false },
  { name: "rejected", file: "quote-rejected.png", label: "已驳回", watermark: true },
];

function findChrome() {
  const candidates = [];
  if (process.env.CHROME_PATH) candidates.push(process.env.CHROME_PATH);
  const playwrightRoot = path.join(process.env.LOCALAPPDATA ?? "", "ms-playwright");
  if (fs.existsSync(playwrightRoot)) {
    const versions = fs
      .readdirSync(playwrightRoot)
      .filter((name) => /^chromium-\d+$/.test(name))
      .sort()
      .reverse();
    for (const version of versions) {
      candidates.push(path.join(playwrightRoot, version, "chrome-win64", "chrome.exe"));
      candidates.push(path.join(playwrightRoot, version, "chrome-win", "chrome.exe"));
    }
  }
  candidates.push("C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe");
  candidates.push("C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe");
  return candidates.find((candidate) => candidate && fs.existsSync(candidate)) ?? null;
}

function pngSize(file) {
  const buffer = fs.readFileSync(file);
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

function run(command, args) {
  const result = spawnSync(command, args, { cwd: root, stdio: "inherit", shell: true });
  if (result.status !== 0) {
    console.error("命令失败：" + command + " " + args.join(" "));
    process.exit(1);
  }
}

if (!process.argv.includes("--skip-build")) {
  run("npx.cmd", ["tsc", "-b"]);
  run("npx.cmd", ["vite", "build", "--base=./"]);
}

const entry = path.join(dist, "index.html");
if (!fs.existsSync(entry)) {
  console.error("dist/index.html 不存在，请先构建");
  process.exit(1);
}

const chrome = findChrome();
if (!chrome) {
  console.error("未找到 Chromium/Chrome，可设置 CHROME_PATH");
  process.exit(1);
}

fs.mkdirSync(shotDir, { recursive: true });
fs.mkdirSync(checkDir, { recursive: true });
fs.mkdirSync(tmpRoot, { recursive: true });
const logLines = [
  "# AC4 四种状态截图（Chromium headless，1600x1200）",
  "# 用相对路径构建后以 file:// 打开 dist/index.html，页面数据来自本地 mock，无外网请求。",
  "",
];

for (const state of STATUSES) {
  const output = path.join(shotDir, state.file);
  const tmpOutput = path.join(tmpRoot, state.file);
  const profile = path.join(tmpRoot, "profile-" + state.name);
  fs.rmSync(tmpOutput, { force: true });
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* profile locked, ignore */ }
  const url = pathToFileURL(entry).href + "?state=" + state.name;
  const result = spawnSync(
    chrome,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      "--allow-file-access-from-files",
      "--hide-scrollbars",
      "--force-device-scale-factor=1",
      "--user-data-dir=" + profile,
      "--window-size=1600,1200",
      "--virtual-time-budget=6000",
      "--screenshot=" + tmpOutput,
      url,
    ],
    { encoding: "utf8" },
  );
  const deadline = Date.now() + 20000;
  while (!fs.existsSync(tmpOutput) && Date.now() < deadline) {
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 200);
  }
  if (!fs.existsSync(tmpOutput)) {
    throw new Error("截图失败：" + state.name + " / " + (result.stderr ?? ""));
  }
  const size = pngSize(tmpOutput);
  fs.copyFileSync(tmpOutput, output);
  fs.rmSync(tmpOutput, { force: true });
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* profile locked, ignore */ }
  logLines.push(
    "AC4 | state=" + state.name + " | 期望状态=" + state.label + " | 期望水印=" + (state.watermark ? "草稿·未审批" : "无") + " | 文件=docs/screenshots/" + state.file + " | 尺寸=" + size.width + "x" + size.height,
  );
}

fs.writeFileSync(path.join(checkDir, "ac-states.log"), logLines.join("\n") + "\n", "utf8");
console.log(logLines.join("\n"));