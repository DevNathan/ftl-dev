import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const extension = fileURLToPath(new URL("../extension", import.meta.url));
const manifest = JSON.parse(readFileSync(join(extension, "package.json"), "utf8"));
manifest.name = "ftl-dev-freemarker";
manifest.displayName = "ftl-dev (freemarker)";
const output = resolve(process.argv[2] ?? join(extension, `${manifest.name}-${manifest.version}.vsix`));

const staging = mkdtempSync(join(tmpdir(), "ftl-dev-marketplace-"));
try {
  cpSync(extension, staging, {
    recursive: true,
    filter(source) {
      const path = relative(extension, source);
      return path !== "node_modules" && path !== "out" && !path.endsWith(".vsix");
    },
  });
  symlinkSync(join(extension, "node_modules"), join(staging, "node_modules"), "dir");
  writeFileSync(join(staging, "package.json"), JSON.stringify(manifest, null, 2) + "\n");
  execFileSync(
    "npx",
    ["--yes", "@vscode/vsce@4.1.1", "package", "--no-dependencies", "--out", output],
    { cwd: staging, stdio: "inherit" },
  );
} finally {
  rmSync(staging, { recursive: true, force: true });
}
