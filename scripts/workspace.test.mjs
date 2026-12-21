// Structural test for the pnpm-workspaces monorepo restructure (APP-001).
// Run from the repo root: `node --test scripts/*.test.mjs` (wired as root
// package.json's "test:scripts" script). Asserts the shape of the restructure,
// not behavior — behavior is covered by each package's own test suite.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

test("pnpm-workspace.yaml lists the four workspace packages", () => {
  assert.ok(existsSync("pnpm-workspace.yaml"), "pnpm-workspace.yaml must exist at repo root");
  const text = readFileSync("pnpm-workspace.yaml", "utf8");
  for (const pkg of ["fab-cli", "fab-app", "pipeline", "manifest-schema"]) {
    assert.match(
      text,
      new RegExp(`(^|\\n)\\s*-\\s*["']?${pkg}["']?\\s*(\\n|$)`),
      `pnpm-workspace.yaml must list "${pkg}"`,
    );
  }
});

test("each workspace package has its own package.json", () => {
  for (const dir of ["fab-cli", "fab-app", "pipeline", "manifest-schema"]) {
    const pkgPath = `${dir}/package.json`;
    assert.ok(existsSync(pkgPath), `${pkgPath} must exist`);
    const pkg = readJson(pkgPath);
    assert.ok(pkg.name, `${pkgPath} must declare a name`);
  }
});

test("root package.json is private and exposes gate + test scripts", () => {
  assert.ok(existsSync("package.json"), "root package.json must exist");
  const pkg = readJson("package.json");
  assert.equal(pkg.private, true, "root package.json must be private");
  assert.ok(pkg.scripts?.gate, "root package.json must define a gate script");
  assert.ok(
    pkg.scripts?.["test:run"] || pkg.scripts?.test,
    "root package.json must define a test script",
  );
});

test("fab-cli/package.json still declares its bin entry", () => {
  const pkg = readJson("fab-cli/package.json");
  assert.ok(pkg.bin && pkg.bin["fab-cli"], "fab-cli/package.json must keep its bin entry");
});

// Licensing: every package and the root are MIT (user decision of 2026-12-21; it
// replaces the APP-004 choice of GPL-3.0-only for fab-cli). Each LICENSE file
// must be the same MIT text, and its copyright line must lead to the original
// repository, so that each copy or fork keeps the attribution.

const COPYRIGHT_LINE =
  "Copyright (c) 2026 Leonardo Marcelino Vieira (https://github.com/Zugruul/fab-cli)";

for (const dir of [".", "fab-cli", "fab-app", "pipeline", "manifest-schema"]) {
  test(`${dir}/package.json declares MIT and has a matching LICENSE file`, () => {
    const pkg = readJson(`${dir}/package.json`);
    assert.equal(pkg.license, "MIT", `${dir}/package.json license field must be MIT`);
    assert.ok(existsSync(`${dir}/LICENSE`), `${dir}/LICENSE must exist`);
    const text = readFileSync(`${dir}/LICENSE`, "utf8");
    assert.match(text, /^MIT License\n/, `${dir}/LICENSE must be MIT text`);
    assert.ok(text.includes(COPYRIGHT_LINE), `${dir}/LICENSE must name the original repository`);
    assert.match(text, /WITHOUT WARRANTY OF ANY KIND/, `${dir}/LICENSE must exclude warranty`);
    assert.equal(text, readFileSync("LICENSE", "utf8"), `${dir}/LICENSE must equal the root LICENSE`);
  });
}

test("fab-cli/package-lock.json names the same license as fab-cli/package.json", () => {
  const lock = readJson("fab-cli/package-lock.json");
  assert.equal(lock.packages[""].license, readJson("fab-cli/package.json").license);
});

// GitHub reads a second licence file at the root as an unknown licence, and then
// it does not show MIT for the repository.
test("the repository root has only one licence file", () => {
  const files = readdirSync(".").filter((f) => /^(un)?licen[sc]e|^copying/i.test(f));
  assert.deepEqual(files, ["LICENSE"]);
});

test("docs/LICENSE.md covers all packages, the older GPL-3.0 versions and the third-party parts", () => {
  const text = readFileSync("docs/LICENSE.md", "utf8");
  for (const part of [
    "fab-cli",
    "fab-app",
    "pipeline",
    "manifest-schema",
    "GPL-3.0",
    "Talishar",
    "fab-cli/lore/",
    "fab-cli/third_party/flesh-and-blood-cards",
    "fab-cli/third_party/fab-rules/",
    "fab-cli/docs/references/",
    "Legend Story Studios",
  ]) {
    assert.ok(text.includes(part), `docs/LICENSE.md must mention ${part}`);
  }
});

// The app and the pipeline stay separate from the command-line tool: they start
// it as a subprocess or read shared data files, never its code (SPEC-APP.md §6.7).
test("Package separation: fab-app, pipeline, and manifest-schema must never depend on fab-cli (workspace or otherwise)", () => {
  const depFields = ["dependencies", "devDependencies", "peerDependencies", "optionalDependencies"];
  const forbidden = ["fab-cli", "fabrary-search"];
  for (const dir of ["fab-app", "pipeline", "manifest-schema"]) {
    const pkg = readJson(`${dir}/package.json`);
    for (const field of depFields) {
      const deps = pkg[field];
      if (!deps) continue;
      // Check both the dependency name (key) and its spec (value) — pnpm
      // aliasing lets a dependency point at fab-cli under an unrelated key,
      // e.g. {"cliTools": "npm:fabrary-search@workspace:*"} or a raw
      // link:/file: path — so the key check alone is bypassable.
      for (const [name, spec] of Object.entries(deps)) {
        assert.ok(
          !forbidden.includes(name),
          `${dir}/package.json ${field} must not depend on fab-cli (package separation)`,
        );
        assert.ok(
          !forbidden.some((f) => String(spec).includes(f)),
          `${dir}/package.json ${field}["${name}"] must not reference fab-cli in its spec (package separation) — got "${spec}"`,
        );
      }
    }
  }
});

// APP-003: after APP-001 moved the pre-existing specs' files into fab-cli/,
// each spec's paths must be updated to match — a stale specPath/backlogPath
// silently breaks the board tooling for that spec. Specs live one per file
// under .neural-network/specs/<id>.yaml (spec-workflow schemaVersion 2.0.0).

test("every spec in .neural-network/specs/ has specPath and backlogPath pointing at files that exist on disk", () => {
  const specsDir = ".neural-network/specs";
  const files = readdirSync(specsDir).filter((f) => /\.ya?ml$/.test(f));
  assert.ok(files.length > 0, `expected at least one spec file under ${specsDir}`);
  for (const file of files) {
    const id = file.replace(/\.ya?ml$/, "");
    const text = readFileSync(join(specsDir, file), "utf8");
    const specPath = text.match(/^specPath:\s*(\S+)/m)?.[1];
    const backlogPath = text.match(/^backlogPath:\s*(\S+)/m)?.[1];
    assert.ok(specPath, `spec "${id}" must declare specPath`);
    assert.ok(backlogPath, `spec "${id}" must declare backlogPath`);
    assert.ok(
      existsSync(specPath),
      `spec "${id}" specPath "${specPath}" must exist on disk (relative to repo root)`,
    );
    assert.ok(
      existsSync(backlogPath),
      `spec "${id}" backlogPath "${backlogPath}" must exist on disk (relative to repo root)`,
    );
  }
});
