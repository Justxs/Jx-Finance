import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

function repoRoot(start) {
  const parent = path.dirname(start);
  if (parent === start) return null;
  return existsSync(path.join(parent, "lefthook.yml")) ? parent : repoRoot(parent);
}

const input = JSON.parse(readFileSync(0, "utf8"));
const file = path.resolve(String(input.tool_input?.file_path ?? ""));
const root = repoRoot(file);
const relative = root ? path.relative(root, file).replaceAll("\\", "/") : "";

if (/^frontend\/.+\.(?:ts|tsx|js|cjs|mjs|json|jsonc|css|md)$/.test(relative) && relative !== "frontend/openapi.json") {
  spawnSync(process.execPath, ["node_modules/vite-plus/bin/vp", "fmt", relative.slice("frontend/".length)], {
    cwd: path.join(root, "frontend"),
    stdio: "ignore",
  });
} else if (/^backend\/.+\.cs$/.test(relative) && !relative.includes("/Infrastructure/Data/Migrations/")) {
  const windows = process.platform === "win32";
  const folder = process.env.DOTNET_ROOT ?? (windows ? path.join(process.env.ProgramFiles, "dotnet") : "/usr/share/dotnet");
  const dotnet = process.env.DOTNET_HOST_PATH ?? path.join(folder, windows ? "dotnet.exe" : "dotnet");
  if (!path.isAbsolute(dotnet)) throw new Error("DOTNET_HOST_PATH must be absolute.");
  spawnSync(dotnet, ["format", "whitespace", ".", "--folder", "--include", relative.slice("backend/".length)], {
    cwd: path.join(root, "backend"),
    stdio: "ignore",
  });
}
