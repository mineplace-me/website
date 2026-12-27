import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { expect, it } from "vite-plus/test";

it.each([
  ["build", ["bluemap:build", "mineplace:build"]],
  ["start", ["bluemap:build", "mineplace:start"]],
  ["serve", ["mineplace:serve"]],
])("vp run %s selects the right package tasks in order", (task, expected) => {
  // Run the real root task with inert package scripts, so no server is started.
  const cwd = mkdtempSync(join(tmpdir(), "mineplace-tasks-"));
  try {
    writeFileSync(join(cwd, "package.json"), readFileSync("package.json"));
    for (const name of ["bluemap", "mineplace"]) {
      const pkg = JSON.parse(readFileSync(`packages/${name}/package.json`, "utf8"));
      const dir = join(cwd, "packages", name);
      mkdirSync(dir, { recursive: true });
      for (const key of Object.keys(pkg.scripts)) {
        pkg.scripts[key] = `echo ${name}:${key}`;
      }
      writeFileSync(join(dir, "package.json"), JSON.stringify(pkg));
    }
    const vp = resolve("node_modules/vite-plus/bin/vp");
    const output = execFileSync(process.execPath, [vp, "run", task], {
      cwd,
      encoding: "utf8",
      timeout: 10000,
    });
    expect(output.match(/^(?:bluemap|mineplace):[\w.]+$/gm)).toEqual(expected);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});
