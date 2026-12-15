import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export function gitOutput(args, input) {
  const candidates = process.platform === "win32"
    ? [path.join(process.env.ProgramFiles, "Git/cmd/git.exe"), path.join(process.env.LOCALAPPDATA, "Programs/Git/cmd/git.exe")]
    : ["/usr/bin/git", "/usr/local/bin/git", "/opt/homebrew/bin/git"];
  const executable = [process.env.GIT_EXECUTABLE, ...candidates].find((file) => file && path.isAbsolute(file) && existsSync(file));
  if (!executable) throw new Error("Set GIT_EXECUTABLE to the absolute path of Git.");
  return execFileSync(executable, args, { cwd: root, input, maxBuffer: 1 << 28 });
}

export function run(command, args, options = {}) {
  const windows = process.platform === "win32";
  const quoted = args.map((arg) => (/\s/.test(arg) ? `"${arg}"` : arg));
  const result = spawnSync(windows ? [command, ...quoted].join(" ") : command, windows ? [] : args, {
    cwd: path.join(root, options.cwd ?? ""),
    env: { ...process.env, ...options.env },
    encoding: "utf8",
    shell: windows,
    stdio: options.capture ? ["ignore", "pipe", "inherit"] : "inherit",
  });
  if (result.error) throw result.error;
  if (result.status !== 0 && !options.allowFailure) throw new Error(`${command} ${args.join(" ")} exited with ${result.status}`);
  return { status: result.status, stdout: result.stdout ?? "" };
}

export function fail(message) {
  console.error(process.env.GITHUB_ACTIONS ? `::error::${message}` : message);
  process.exit(1);
}

export function scaffold(folder, files) {
  if (existsSync(folder)) fail(`${folder} already exists.`);
  mkdirSync(folder, { recursive: true });
  for (const [file, content] of Object.entries(files)) writeFileSync(path.join(folder, file), content);
  console.log(`Created ${Object.keys(files).length} files in ${path.relative(root, folder).replaceAll(path.sep, "/")}.`);
}
