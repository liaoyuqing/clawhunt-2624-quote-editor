import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const eslintBin = path.join(root, "node_modules", "eslint", "bin", "eslint.js");
const logPath = path.join(root, "docs", "checks", "money-arithmetic.log");
const lines = [];

function run(args, allowFailure = false) {
  lines.push(`$ node node_modules/eslint/bin/eslint.js ${args.join(" ")}`);
  const result = spawnSync(process.execPath, [eslintBin, ...args], {
    cwd: root,
    encoding: "utf8",
  });
  const raw = `${result.stdout ?? ""}${result.stderr ?? ""}`.trim();
  const output = raw.split(root + path.sep).join("").split(root).join("").replace(/\\/g, "/");
  if (output) lines.push(output);
  lines.push(`[exit code: ${result.status}]`, "");
  if (!allowFailure && result.status !== 0) {
    console.error(lines.join("\n"));
    process.exit(1);
  }
  return { status: result.status, output };
}

fs.mkdirSync(path.dirname(logPath), { recursive: true });
lines.push("# 金额只读审计：自定义 ESLint 规则 + 源文件扫描", "");

const pageCheck = run(["src/pages", "src/components", "--max-warnings=0"]);
if (pageCheck.status !== 0) {
  console.error("页面/组件存在金额算术或 lint 错误");
  process.exit(1);
}
lines.push("结果：页面与组件目录 0 个金额算术错误（exit 0）。", "");

const fixture = run(["-c", "eslint.config.fixture.js", "lint-fixtures", "--max-warnings=0"], true);
if (fixture.status !== 1 || !fixture.output.includes("no-money-arithmetic")) {
  console.error("反向对照失败：规则没有拦住故意违规的 fixture");
  process.exit(1);
}
lines.push("结果：反向对照 fixture 被规则拦下（exit 1），说明规则不是空转。", "");

const moneyProp = "(?:unitPriceCents|subtotalCents|discountCents|taxCents|totalCents|amountCents)";
const moneyToken = new RegExp("\\." + moneyProp + "\\b");
const arithmeticLeft = new RegExp("\\." + moneyProp + "\\b\\s*[-+*/%]");
const arithmeticRight = new RegExp("[-+*/%]\\s*[A-Za-z_$][\\w$]*\\." + moneyProp + "\\b");
const scanDirs = [path.join(root, "src", "pages"), path.join(root, "src", "components")];
const files = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const absolute = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(absolute);
    else if (/\.(ts|tsx)$/.test(entry.name) && !entry.name.endsWith(".test.tsx")) files.push(absolute);
  }
}
scanDirs.forEach(walk);
lines.push(`# 源文件扫描（${files.length} 个页面/组件文件）`);
const hits = [];
for (const file of files) {
  const relative = path.relative(root, file).replace(/\\/g, "/");
  fs.readFileSync(file, "utf8")
    .split(/\r?\n/)
    .forEach((line, index) => {
      if ((moneyToken.test(line) && (arithmeticLeft.test(line) || arithmeticRight.test(line))) || new RegExp("Math\\.(?:round|floor|ceil)\\(\\s*[A-Za-z_$][\\w$.]*\\." + moneyProp).test(line)) {
        hits.push(`${relative}:${index + 1}: ${line.trim()}`);
      }
    });
}
if (hits.length > 0) {
  lines.push("命中金额算术的行：", ...hits);
  fs.writeFileSync(logPath, `${lines.join("\n")}\n`, "utf8");
  console.error(hits.join("\n"));
  process.exit(1);
}
lines.push(`扫描结果：${files.length} 个文件中 0 处金额字段算术运算。`);
fs.writeFileSync(logPath, `${lines.join("\n")}\n`, "utf8");
console.log(lines.join("\n"));
console.log(`\n已写入 ${path.relative(root, logPath)}`);
