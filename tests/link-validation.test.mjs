import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  symlinkSync,
  writeFileSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve, posix, win32 } from "node:path";
import {
  repositoryIdentity,
  pageIdentity,
  validateLocalTarget,
} from "../tools/requested-file-identity.mjs";
import { validatePhysicalTarget } from "../tools/physical-link-target.mjs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createHash } from "node:crypto";
import { test } from "node:test";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const cli = join(root, "tools/check-links.mjs");
const control = pathToFileURL(
  join(root, "tests/link-validation/import-control.mjs"),
).href;
const observer = pathToFileURL(
  join(root, "tests/link-validation/containment-observer.mjs"),
).href;
const contractBytes = readFileSync(
  join(root, "tests/link-validation/contract.json"),
);
assert.equal(
  createHash("sha256").update(contractBytes).digest("hex"),
  "ce3927d1a459025450ac75560686412bb803e97e3be1e9300ce57c7478305e33",
);
const contract = JSON.parse(contractBytes);
const lintPackage = JSON.parse(
  readFileSync(join(root, "node_modules/markdownlint-cli2/package.json")),
);
const lint = join(
  root,
  "node_modules/markdownlint-cli2",
  lintPackage.bin["markdownlint-cli2"],
);
function createFixture(t, files) {
  const dir = mkdtempSync(join(tmpdir(), "link-regression-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const [name, content] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    writeFileSync(join(dir, name), content);
  }
  return dir;
}
function runNode(dir, args, env = process.env) {
  const result = spawnSync(process.execPath, args, {
    cwd: dir,
    encoding: "utf8",
    timeout: 30000,
    env,
  });
  const output = result.stdout + result.stderr;
  assert.equal(result.error, undefined, output);
  assert.equal(result.signal, null, output);
  return { ...result, output };
}
function checkLinks(dir, paths, mode) {
  return runNode(dir, [...(mode ? ["--import", control] : []), cli, ...paths], {
    ...process.env,
    LINK_TEST_CONTROL: mode || "",
  });
}
function checkLinksObserved(parent, dir, paths, options = {}) {
  const { expectSourceRequest = true } = options;
  const canonicalParent = realpathSync(parent);
  const canonicalDir = realpathSync(dir);
  const logFile = join(canonicalParent, "containment-observer.jsonl");
  rmSync(logFile, { force: true });
  const result = runNode(canonicalDir, ["--import", observer, cli, ...paths], {
    ...process.env,
    LINK_OBSERVE_PARENT: canonicalParent,
    LINK_OBSERVE_ROOT: canonicalDir,
    LINK_OBSERVE_LOG: logFile,
  });
  const events = existsSync(logFile)
    ? readFileSync(logFile, "utf8")
        .trim()
        .split("\n")
        .filter(Boolean)
        .map((line) => JSON.parse(line))
    : [];
  rmSync(logFile, { force: true });
  const observedInRootFs = events.some((event) => event.kind === "fs-in-root");
  const httpMain = events
    .filter((event) => event.kind === "http" && event.url !== "/probe.md")
    .map((event) => `${event.method} ${event.url}`);
  assert.ok(observedInRootFs, "Filesystem observer did not observe in-root IO");
  if (expectSourceRequest) {
    assert.ok(
      httpMain.includes(`GET /${paths[0]}`),
      `HTTP observer did not observe source request: ${JSON.stringify(httpMain)}`,
    );
  }
  const outsideFs = events.filter(
    (event) =>
      event.kind === "fs" &&
      event.relFromParent !== "containment-observer.jsonl",
  );
  return {
    ...result,
    outsideFs,
    outsideMetadata: outsideFs.filter((event) => event.access === "metadata"),
    outsideContentOrOpen: outsideFs.filter(
      (event) => event.access === "content" || event.access === "open",
    ),
    httpMain,
    inRootAccess: events
      .filter((event) => event.kind === "fs-in-root")
      .map((event) => event.access),
  };
}
for (const contractCase of contract.cases) {
  test(`Link contract: ${contractCase.name}`, (t) => {
    const dir = createFixture(t, contractCase.files);
    const originalContents = new Map(
      Object.keys(contractCase.files).map((file) => [
        file,
        readFileSync(join(dir, file)),
      ]),
    );
    const result = checkLinks(dir, contractCase.inputs);
    // Local acceptance is checked independently of external URLs, which are skipped.
    assert.equal(
      result.status,
      contractCase.expected_local ? 0 : 1,
      result.output,
    );
    const report = JSON.parse(result.stdout);
    for (const link of report.result.links.filter((link) =>
      /^https?:/.test(link.url),
    )) {
      assert.equal(link.state, "SKIPPED", JSON.stringify(link));
    }
    if (
      contractCase.name.startsWith("yaml-") ||
      contractCase.name === "cross-malformed-metadata"
    ) {
      assert.ok(report.yamlErrors.length, result.stdout);
    }
    const authoring = runNode(dir, [
      lint,
      "--config",
      join(root, ".markdownlint-cli2.jsonc"),
      ...contractCase.inputs,
    ]);
    assert.equal(
      authoring.status,
      contractCase.expected_lint ? 0 : 1,
      authoring.output,
    );
    if (contractCase.owner === "markdownlint")
      assert.match(authoring.stderr, /error MDX001\//);
    if (contractCase.name === "dual-name-same") {
      assert.equal(result.status, 0);
    }
    for (const [file, originalContent] of originalContents) {
      assert.deepEqual(readFileSync(join(dir, file)), originalContent);
    }
  });
}
const phantom =
  "---\nprobe: phantom\n---\n\n# Body\n\n[metadata](#probe-phantom)\n";
test("single-key phantom: effective hook rejects metadata destination", (t) => {
  const dir = createFixture(t, { "source.md": phantom });
  const result = checkLinks(dir, ["source.md"]);
  assert.equal(result.status, 1, result.stderr);
  const phantomLink = JSON.parse(result.stdout).result.links.find(
    (link) => link.url === "source.md#probe-phantom",
  );
  assert.ok(phantomLink, result.output);
  assert.equal(phantomLink.state, "BROKEN", result.output);
  assert.equal(phantomLink.status, 200, result.output);
});
for (const mode of ["disabled", "isolated"]) {
  test(`startup fails closed with ${mode} hook before reading repository input`, (t) => {
    const dir = createFixture(t, { "source.md": phantom });
    const result = checkLinks(dir, ["does-not-exist.md"], mode);
    assert.equal(result.status, 2);
    assert.match(result.stderr, /startup self-check failed/);
    assert.equal(result.stdout, "");
    assert.doesNotMatch(result.stderr, /glob/);
  });
}
test("double registration preserves body and metadata isolation", (t) => {
  for (const [content, expectedStatus] of [
    [phantom, 1],
    [phantom.replace("#probe-phantom", "#body"), 0],
  ]) {
    const dir = createFixture(t, { "source.md": content });
    const result = checkLinks(dir, ["source.md"], "double");
    assert.equal(result.status, expectedStatus, result.output);
  }
});
test("fresh CLI invocations are deterministic", (t) => {
  const dir = createFixture(t, { "source.md": phantom });
  const results = Array.from({ length: 3 }, () =>
    checkLinks(dir, ["source.md"]),
  );
  assert.ok(results.every((r) => r.status === 1));
  assert.equal(results[0].stdout, results[1].stdout);
  assert.equal(results[1].stdout, results[2].stdout);
});
test("batch diagnostics name both original malformed files", (t) => {
  const dir = createFixture(t, {
    "first.md": "---\na: [broken\n---\n",
    "second.md": "---\na: 1\na: 2\n---\n",
  });
  const result = checkLinks(dir, ["first.md", "second.md"]);
  assert.equal(result.status, 1, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.deepEqual(
    report.result.links
      .filter((link) => link.state === "BROKEN")
      .map((link) => link.url)
      .sort(),
    ["first.md", "second.md"],
  );
  assert.equal(report.yamlErrors.length, 2);
});
test("native hook-disabled control exposes phantom-anchor false green", (t) => {
  const dir = createFixture(t, { "source.md": phantom });
  const result = runNode(dir, [
    join(root, "tests/link-validation/native-control.mjs"),
  ]);
  assert.equal(result.status, 0, result.output);
  assert.equal(JSON.parse(result.stdout).passed, true);
});

// Exercise directory destinations in addition to the fixed contract cases.
const directoryCases = [
  { name: "relative directory", target: "docs" },
  { name: "trailing slash", target: "docs/" },
  { name: "empty directory", target: "empty/" },
  { name: "nested directory", target: "docs/nested/" },
  {
    name: "parent-relative directory",
    input: "docs/source.md",
    target: "../docs/nested",
  },
  { name: "dot-segment normalization", target: "docs/../docs/nested/" },
  { name: "encoded space", target: "space%20dir/" },
  { name: "literal space", target: "<space dir/>" },
  { name: "encoded unicode", target: "caf%C3%A9/" },
  { name: "query preserved through redirect", target: "docs?view=tree" },
  { name: "missing directory", target: "absent", fails: true },
  { name: "missing directory with slash", target: "absent/", fails: true },
  { name: "missing nested directory", target: "docs/absent/", fails: true },
  { name: "file with trailing slash", target: "docs/file.md/", fails: true },
  { name: "file fragment", target: "docs/file.md#file" },
  { name: "missing file fragment", target: "docs/file.md#absent", fails: true },
  { name: "fragment only", target: "#source" },
  { name: "missing fragment only", target: "#absent", fails: true },
  { name: "index fragment", target: "indexed/#present" },
  { name: "missing index fragment", target: "indexed/#absent", fails: true },
  // Native generated listings have no HTML content type and no fragment contract.
  {
    name: "listing fragment is not validated by native Linkinator",
    target: "docs/#absent",
  },
];
for (const directoryCase of directoryCases) {
  test(`directory contract: ${directoryCase.name}`, (t) => {
    const input = directoryCase.input || "source.md";
    const files = {
      "docs/file.md": "# File\n",
      "docs/nested/keep.txt": "nested\n",
      "space dir/keep.txt": "space\n",
      "café/keep.txt": "unicode\n",
      "indexed/index.html": '<h1 id="present">Present</h1>\n',
      [input]: `# Source\n\n[directory case](${directoryCase.target})\n\n[external](https://example.invalid/)\n`,
    };
    const dir = createFixture(t, files);
    mkdirSync(join(dir, "empty"));
    const init = spawnSync("git", ["init", "--quiet"], {
      cwd: dir,
      encoding: "utf8",
    });
    assert.ifError(init.error);
    assert.equal(init.signal, null, init.stdout + init.stderr);
    assert.equal(init.status, 0, init.stdout + init.stderr);
    const result = checkLinks(dir, [input]);
    assert.equal(result.status, directoryCase.fails ? 1 : 0, result.output);
    const report = JSON.parse(result.stdout);
    assert.equal(report.yamlErrors.length, 0);
    assert.ok(
      report.result.links.some(
        (link) =>
          link.url === "https://example.invalid/" && link.state === "SKIPPED",
      ),
    );
    // Successful same-document fragments need no separate Linkinator result.
    if (directoryCase.target !== "#source") {
      assert.ok(
        report.result.links.some(
          (link) => link.displayText === "directory case",
        ),
      );
    }
    for (const [name, content] of Object.entries(files)) {
      assert.equal(readFileSync(join(dir, name), "utf8"), content);
    }
  });
}
test("directory contract: outside-root directory cannot be served", (t) => {
  const outsideFiles = {
    "outside/index.html": "<h1>Outside</h1>\n",
    "outside/target.md": "# Outside Target\n",
    "repo-sibling/index.html": "<h1>Prefix-sharing sibling</h1>\n",
    "repo-sibling/target.md": "# Sibling Target\n",
    "repo-sibling.md": "# Sibling Root File\n",
    "repox/target.md": "# Repox Target\n",
  };
  const parent = createFixture(t, outsideFiles);
  const dir = join(parent, "repo");
  mkdirSync(join(dir, "docs"), { recursive: true });
  writeFileSync(join(dir, "docs/page.md"), "# Page\n");

  // Positive in-root control alongside sibling directories must still pass.
  const positiveSource = "# Source\n\n[valid](docs/page.md#page)\n";
  writeFileSync(join(dir, "source.md"), positiveSource);
  const positive = checkLinksObserved(parent, dir, ["source.md"]);
  assert.equal(positive.status, 0, positive.output);
  const positiveReport = JSON.parse(positive.stdout);
  assert.equal(positiveReport.result.passed, true);
  assert.equal(positiveReport.yamlErrors.length, 0);
  assert.deepEqual(positive.outsideFs, []);

  // WHATWG URL resolution clamps literal .. at the URL root. Encoded slashes
  // exercise lexical containment, including prefix-sharing sibling directories.
  const outsideCases = [
    { input: "source.md", target: "../outside/" },
    { input: "source.md", target: "..%2Foutside/" },
    { input: "source.md", target: "../repo-sibling/" },
    { input: "source.md", target: "..%2Frepo-sibling/target.md" },
    {
      input: "source.md",
      target: "..%2Frepo-sibling/target.md#sibling-target",
    },
    { input: "source.md", target: "..%2frepo-sibling/target.md" },
    { input: "source.md", target: "/..%2Frepo-sibling/target.md" },
    { input: "source.md", target: "%2e%2e%2Frepo-sibling/target.md" },
    { input: "source.md", target: "docs/..%2F..%2Frepo-sibling/target.md" },
    { input: "docs/source.md", target: "..%2F..%2Frepo-sibling/target.md" },
    { input: "source.md", target: "..%2Frepox/target.md" },
    { input: "source.md", target: "..%2Frepo-sibling/" },
    { input: "source.md", target: "..%2Frepox/" },
    { input: "source.md", target: "..%2Frepo-sibling.md" },
  ];
  for (const { input, target } of outsideCases) {
    const source = `# Source\n\n[outside](${target})\n`;
    writeFileSync(join(dir, input), source);
    const result = checkLinksObserved(parent, dir, [input]);
    assert.equal(result.status, 1, `${target}: ${result.output}`);
    const report = JSON.parse(result.stdout);
    assert.equal(report.result.passed, false, target);
    assert.equal(report.yamlErrors.length, 0, target);
    assert.ok(
      report.result.links.some(
        (link) => link.url === input && link.state === "OK",
      ),
      `${target}: input ${input} did not scan cleanly`,
    );
    const outsideLinks = report.result.links.filter(
      (link) => link.displayText === "outside",
    );
    assert.equal(outsideLinks.length, 1, `${target}: expected one target link`);
    assert.equal(outsideLinks[0].parent, input, target);
    assert.ok(
      outsideLinks[0].state === "BROKEN" || outsideLinks[0].state === "SKIPPED",
      `${target}: unexpected target state ${outsideLinks[0].state}`,
    );
    assert.deepEqual(
      result.outsideFs,
      [],
      `${target}: unexpected outside filesystem access`,
    );
    assert.equal(readFileSync(join(dir, input), "utf8"), source);
    for (const [rel, expected] of Object.entries(outsideFiles)) {
      assert.equal(readFileSync(join(parent, rel), "utf8"), expected, rel);
    }
  }
});
test("temporary target guard: blocks encoded outside-root and malformed targets before requests", (t) => {
  const parent = createFixture(t, {
    "outside/index.html": "<h1>Outside</h1>\n",
    "repo-sibling/target.md": "# Sibling Target\n",
    "repox/target.md": "# Repox Target\n",
  });
  const dir = join(parent, "repo");
  mkdirSync(join(dir, "docs"), { recursive: true });
  writeFileSync(join(dir, "docs/page.md"), "# Page\n");
  const allowedPaths = new Set(["/source.md", "/docs/page.md", "/"]);

  for (const target of [
    "..%2Frepo-sibling/target.md",
    "..%2Frepox/",
    "..%2Foutside/",
    "docs%2Fpage.md#page",
    "docs%zz/page.md",
  ]) {
    writeFileSync(
      join(dir, "source.md"),
      `# Source\n\n[valid](docs/page.md#page)\n[root](/)\n[blocked](${target})\n[external](https://example.invalid/)\n`,
    );
    const result = checkLinksObserved(parent, dir, ["source.md"]);
    assert.equal(result.status, 1, `${target}: ${result.output}`);
    const report = JSON.parse(result.stdout);
    assert.equal(report.result.passed, false, target);
    assert.deepEqual(report.blockedTargets, [target], target);
    assert.ok(
      report.result.links.some(
        (link) =>
          link.url === target &&
          link.state === "SKIPPED" &&
          link.parent === "source.md" &&
          link.displayText === "blocked",
      ),
      target,
    );
    assert.deepEqual(result.outsideFs, [], target);
    for (const req of result.httpMain) {
      const pathname = req.slice(req.indexOf(" ") + 1);
      assert.ok(
        allowedPaths.has(pathname),
        `${target}: unexpected HTTP request ${req}`,
      );
    }
  }
});
test("temporary target guard: blocked links fail and report their source", (t) => {
  const dir = createFixture(t, {
    "source.md":
      "# Source\n\n[valid](docs/page.md#page)\n[root](/)\n[ambiguous](docs%2Fpage.md#page)\n[external](https://example.invalid/)\n",
    "docs/page.md": "# Page\n",
  });
  const result = checkLinks(dir, ["source.md"]);

  assert.equal(result.status, 1, result.output);
  const report = JSON.parse(result.stdout);
  assert.equal(report.result.passed, false);
  assert.deepEqual(report.blockedTargets, ["docs%2Fpage.md#page"]);
  assert.ok(
    report.result.links.some(
      (link) =>
        link.url === "docs%2Fpage.md#page" &&
        link.state === "SKIPPED" &&
        link.parent === "source.md" &&
        link.displayText === "ambiguous",
    ),
  );
  assert.ok(
    report.result.links.some(
      (link) => link.displayText === "root" && link.state === "OK",
    ),
  );
  assert.ok(
    report.result.links.some(
      (link) => link.url === "docs/page.md" && link.state === "OK",
    ),
  );
  assert.ok(
    report.result.links.some(
      (link) =>
        link.url === "https://example.invalid/" && link.state === "SKIPPED",
    ),
  );
});
test("physical link containment preserves in-repository file and directory aliases", (t) => {
  const parent = createFixture(t, {
    "repo/source.md":
      "[file](alias.md#target)\n[redirect](alias-dir#present)\n",
    "repo/docs/page.md": "# Target\n\n[external](https://example.invalid/)\n",
    "repo/docs/index.html": '<h2 id="present">Present</h2>\n',
  });
  const dir = join(parent, "repo");
  try {
    symlinkSync(join(dir, "docs", "page.md"), join(dir, "alias.md"), "file");
    symlinkSync(
      join(dir, "docs"),
      join(dir, "alias-dir"),
      process.platform === "win32" ? "junction" : "dir",
    );
  } catch (error) {
    if (process.platform !== "win32" || error.code !== "EPERM") throw error;
    t.skip("Windows fixture does not have permission to create file symlinks");
    return;
  }

  const result = checkLinksObserved(parent, dir, ["source.md"]);
  assert.equal(result.status, 0, result.output);
  const report = JSON.parse(result.stdout);
  for (const url of ["alias.md", "alias-dir"]) {
    assert.ok(
      report.result.links.some(
        (link) => link.url === url && link.state === "OK",
      ),
      result.output,
    );
  }
  for (const target of ["alias-dir", "alias-dir/"]) {
    assert.ok(
      result.httpMain.some((request) => request.endsWith(` /${target}`)),
      result.output,
    );
  }
  for (const access of ["metadata", "content"]) {
    assert.ok(result.inRootAccess.includes(access), result.output);
  }
  const selectedAlias = checkLinks(dir, ["alias.md"]);
  assert.equal(selectedAlias.status, 0, selectedAlias.output);
  const selectedReport = JSON.parse(selectedAlias.stdout);
  assert.ok(
    selectedReport.result.links.some(
      (link) => link.displayText === "external" && link.state === "SKIPPED",
    ),
  );
});

test("physical target check rejects canonical locations outside the root", async (t) => {
  const parent = createFixture(t, {
    "repo/docs/page.md": "# In repository\n",
    "repo-sibling/index.html": "<h1>Synthetic sibling</h1>\n",
  });
  const root = realpathSync(join(parent, "repo"));
  const sibling = join(realpathSync(parent), "repo-sibling");

  await assert.doesNotReject(validatePhysicalTarget(root, root));
  await assert.doesNotReject(
    validatePhysicalTarget(root, join(root, "docs", "not-present.html")),
  );
  await assert.rejects(
    validatePhysicalTarget(root, join(sibling, "index.html")),
    /outside the repository/,
  );
  await assert.rejects(
    validatePhysicalTarget(root, join(sibling, "missing.html")),
    /outside the repository/,
  );

  const alias = join(root, "directory-alias");
  try {
    symlinkSync(
      sibling,
      alias,
      process.platform === "win32" ? "junction" : "dir",
    );
  } catch (error) {
    if (process.platform !== "win32" || error.code !== "EPERM") throw error;
    t.skip(
      "Windows fixture does not have permission to create a directory alias",
    );
    return;
  }
  // Exercise the filesystem boundary itself without serving the alias.
  for (const name of ["index.html", "missing.html"]) {
    await assert.rejects(
      validatePhysicalTarget(root, join(alias, name)),
      /outside the repository/,
    );
  }
});

test("physical link containment rejects an unresolvable index before requesting it", (t) => {
  const parent = createFixture(t, {
    "repo/source.md": "[directory](docs/)\n[redirect](docs)\n",
    "repo/docs/keep.txt": "Keep the directory available for listings.\n",
  });
  const dir = join(parent, "repo");
  try {
    symlinkSync("index.html", join(dir, "docs", "index.html"), "file");
  } catch (error) {
    if (process.platform !== "win32" || error.code !== "EPERM") throw error;
    t.skip("Windows fixture does not have permission to create file symlinks");
    return;
  }

  const result = checkLinksObserved(parent, dir, ["source.md"]);
  assert.equal(result.status, 1, result.output);
  assert.deepEqual(JSON.parse(result.stdout).blockedTargets, ["docs/"]);
  assert.ok(
    result.httpMain.some((request) => request.endsWith(" /docs")),
    result.output,
  );
  assert.ok(
    result.httpMain.every((request) => !request.endsWith(" /docs/")),
    result.output,
  );
});

test("physical link containment rejects outside-resolving file, directory, index, redirect, and input aliases", (t) => {
  const outsideFiles = {
    "repo-sibling/target.md": "# Sibling Target\n",
    "repo-sibling/index.html": '<h1 id="sibling">Sibling Index</h1>\n',
  };
  const parent = createFixture(t, {
    ...outsideFiles,
    "repo/docs/page.md": "# In-Root Page\n",
    "repo/mixed/keep.txt": "keep\n",
  });
  const dir = join(parent, "repo");
  const sibling = join(parent, "repo-sibling");
  const dirType = process.platform === "win32" ? "junction" : "dir";
  try {
    symlinkSync(
      join(sibling, "target.md"),
      join(dir, "outside-file.md"),
      "file",
    );
    symlinkSync("outside-file.md", join(dir, "chained-outside.md"), "file");
    symlinkSync(sibling, join(dir, "outside-dir"), dirType);
    symlinkSync(
      join(sibling, "index.html"),
      join(dir, "mixed", "index.html"),
      "file",
    );
  } catch (error) {
    if (process.platform !== "win32" || error.code !== "EPERM") throw error;
    t.skip("Windows fixture does not have permission to create symlinks");
    return;
  }

  const targetCases = [
    {
      target: "outside-file.md",
      blocked: "outside-file.md",
      allowedPaths: new Set(["/source.md", "/docs/page.md"]),
    },
    {
      target: "outside-file.md#sibling-target",
      blocked: "outside-file.md#sibling-target",
      allowedPaths: new Set(["/source.md", "/docs/page.md"]),
    },
    {
      target: "chained-outside.md",
      blocked: "chained-outside.md",
      allowedPaths: new Set(["/source.md", "/docs/page.md"]),
    },
    {
      target: "outside-dir/",
      blocked: "outside-dir/",
      allowedPaths: new Set(["/source.md", "/docs/page.md"]),
    },
    {
      target: "outside-dir",
      blocked: "outside-dir",
      allowedPaths: new Set(["/source.md", "/docs/page.md"]),
    },
    {
      target: "outside-dir/target.md",
      blocked: "outside-dir/target.md",
      allowedPaths: new Set(["/source.md", "/docs/page.md"]),
    },
    {
      target: "outside-dir/missing.md",
      blocked: "outside-dir/missing.md",
      allowedPaths: new Set(["/source.md", "/docs/page.md"]),
    },
    {
      target: "mixed/",
      blocked: "mixed/",
      allowedPaths: new Set(["/source.md", "/docs/page.md"]),
    },
    {
      // Slashless in-root directory redirects 301 -> /mixed/, where the
      // redirect callback blocks the outside-resolving index.html before
      // requesting /mixed/.
      target: "mixed",
      blocked: "mixed/",
      allowedPaths: new Set(["/source.md", "/docs/page.md", "/mixed"]),
      expectRedirectSource: "/mixed",
    },
  ];

  for (const entry of targetCases) {
    const source = `# Source\n\n[valid](docs/page.md#in-root-page)\n[outside](${entry.target})\n`;
    writeFileSync(join(dir, "source.md"), source);
    const result = checkLinksObserved(parent, dir, ["source.md"]);
    assert.equal(result.status, 1, `${entry.target}: ${result.output}`);
    const report = JSON.parse(result.stdout);
    assert.equal(report.result.passed, false, entry.target);
    assert.equal(report.yamlErrors.length, 0, entry.target);
    assert.deepEqual(report.blockedTargets, [entry.blocked], entry.target);
    assert.ok(
      report.result.links.some(
        (link) => link.url === "source.md" && link.state === "OK",
      ),
      `${entry.target}: source.md did not scan cleanly`,
    );
    assert.ok(
      report.result.links.some(
        (link) => link.url === "docs/page.md" && link.state === "OK",
      ),
      `${entry.target}: valid in-root control did not pass`,
    );
    const outsideLinks = report.result.links.filter(
      (link) => link.displayText === "outside",
    );
    assert.equal(outsideLinks.length, 1, entry.target);
    assert.equal(outsideLinks[0].parent, "source.md", entry.target);
    assert.ok(
      outsideLinks[0].state === "BROKEN" || outsideLinks[0].state === "SKIPPED",
      `${entry.target}: unexpected target state ${outsideLinks[0].state}`,
    );
    for (const req of result.httpMain) {
      const pathname = req.slice(req.indexOf(" ") + 1);
      assert.ok(
        entry.allowedPaths.has(pathname),
        `${entry.target}: unexpected HTTP request ${req}`,
      );
    }
    if (entry.expectRedirectSource) {
      assert.ok(
        result.httpMain.some((req) =>
          req.endsWith(` ${entry.expectRedirectSource}`),
        ),
        `${entry.target}: expected redirect probe to ${entry.expectRedirectSource}`,
      );
    }
    assert.ok(
      result.inRootAccess.includes("metadata") &&
        result.inRootAccess.includes("content"),
      `${entry.target}: observer did not confirm in-root metadata and content reads`,
    );
    assert.ok(
      result.outsideMetadata.length > 0,
      `${entry.target}: observer did not record canonicalization metadata inspection`,
    );
    assert.deepEqual(
      result.outsideContentOrOpen,
      [],
      `${entry.target}: unexpected outside content read or handle open: ${JSON.stringify(result.outsideContentOrOpen)}`,
    );
    assert.equal(readFileSync(join(dir, "source.md"), "utf8"), source);
    for (const [rel, expected] of Object.entries(outsideFiles)) {
      assert.equal(readFileSync(join(parent, rel), "utf8"), expected, rel);
    }
  }

  // Outside-resolving alias passed directly as an initial CLI input must fail
  // requested-file attestation (exit 2) before stat or server startup.
  const initialInput = checkLinksObserved(parent, dir, ["outside-file.md"], {
    expectSourceRequest: false,
  });
  assert.equal(initialInput.status, 2, initialInput.output);
  assert.equal(initialInput.stdout, "");
  assert.match(initialInput.stderr, /Requested-file attestation failed/);
  assert.match(initialInput.stderr, /outside the repository/);
  assert.deepEqual(initialInput.httpMain, []);
  assert.ok(
    initialInput.outsideMetadata.length > 0,
    "initial input: observer did not record canonicalization metadata inspection",
  );
  assert.deepEqual(initialInput.outsideContentOrOpen, []);
  for (const [rel, expected] of Object.entries(outsideFiles)) {
    assert.equal(readFileSync(join(parent, rel), "utf8"), expected, rel);
  }
});

test("native directory control: default rejects, directory listing accepts", (t) => {
  const dir = createFixture(t, {
    "source.md": "[docs](docs)\n",
    "docs/keep.txt": "keep\n",
  });
  for (const enabled of [false, true]) {
    const result = runNode(dir, [
      join(root, "tests/link-validation/native-control.mjs"),
      ...(enabled ? ["--directory-listing"] : []),
    ]);
    assert.equal(result.status, enabled ? 0 : 1, result.output);
    const link = JSON.parse(result.stdout).links.find(
      (link) => link.url === "docs",
    );
    assert.equal(link.status, enabled ? 200 : 404);
    assert.equal(link.state, enabled ? "OK" : "BROKEN");
  }
});

// These are literal argv values, not shell patterns. Unsupported selections
// must fail closed; successful literal-file support remains an upstream concern.
const requestedPathCases = [
  { name: "ordinary.md", validStatus: 0, brokenStatus: 1 },
  { name: "nested/deeper/new.md", validStatus: 0, brokenStatus: 1 },
  { name: "with space.md", validStatus: 0, brokenStatus: 1 },
  { name: "!bang.md", validStatus: 0, brokenStatus: 1 },
  {
    name: "choice{a,b}.md",
    decoy: "choicea.md",
    validStatus: 2,
    brokenStatus: 2,
  },
  { name: "meta[ab].md", decoy: "metaa.md", validStatus: 2, brokenStatus: 2 },
  { name: "plus+(a).md", decoy: "plusa.md", validStatus: 2, brokenStatus: 2 },
  { name: "#hash.md", validStatus: 2, brokenStatus: 2 },
  { name: "percent%23.md", validStatus: 1, brokenStatus: 1 },
  // Windows forbids these characters in filenames, not the other matrix cases.
  ...(process.platform === "win32"
    ? []
    : [
        {
          name: "star*.md",
          decoy: "star-decoy.md",
          validStatus: 2,
          brokenStatus: 1,
        },
        {
          name: "question?.md",
          decoy: "questionx.md",
          validStatus: 1,
          brokenStatus: 1,
        },
        {
          name: "at@(a|b).md",
          decoy: "ata.md",
          validStatus: 2,
          brokenStatus: 2,
        },
      ]),
];
for (const entry of requestedPathCases) {
  test(`requested-file attestation: ${entry.name}`, (t) => {
    const files = { [entry.name]: "# Source\n" };
    if (entry.decoy) files[entry.decoy] = "# Decoy\n";
    const dir = createFixture(t, files);
    for (const broken of [false, true]) {
      const content = "# Source\n" + (broken ? "\n[missing](absent.md)\n" : "");
      writeFileSync(join(dir, entry.name), content);
      const result = checkLinks(dir, [entry.name]);
      assert.equal(
        result.status,
        broken ? entry.brokenStatus : entry.validStatus,
        result.output,
      );
      if (result.status === 2) {
        assert.match(result.stderr, /Requested-file attestation failed/);
        assert.ok(result.stderr.includes(entry.name), result.stderr);
        assert.equal(result.stdout, "");
      } else if (result.status === 0) {
        const report = JSON.parse(result.stdout);
        assert.deepEqual(
          report.result.links.map((link) => decodeURIComponent(link.url)),
          [entry.name],
        );
      }
      assert.equal(readFileSync(join(dir, entry.name), "utf8"), content);
    }
    rmSync(join(dir, entry.name));
    const missing = checkLinks(dir, [entry.name]);
    assert.equal(missing.status, 2, missing.stdout + missing.stderr);
    assert.match(missing.stderr, /Requested-file attestation failed/);
    assert.ok(missing.stderr.includes(entry.name), missing.stderr);
  });
}

test("requested-file attestation: batches, duplicate inputs and linked targets", (t) => {
  const dir = createFixture(t, {
    "first.md":
      "# First\n\n[target](target.md#target)\n[redirect](docs)\n[external](https://example.invalid/)\n",
    "second.md": "# Second\n",
    "target.md": "# Target\n",
    "docs/index.html": "<h1>Directory</h1>\n",
    "choice{a,b}.md": "# Source\n\n[missing](absent.md)\n",
    "choicea.md": "# Decoy\n",
    "#hash.md": "# Source\n\n[missing](absent.md)\n",
  });
  for (const paths of [
    ["first.md", "second.md"],
    ["second.md", "first.md"],
    ["first.md", "./first.md"],
  ]) {
    const result = checkLinks(dir, paths);
    assert.equal(result.status, 0, result.output);
    const links = JSON.parse(result.stdout).result.links;
    assert.ok(
      links.some((link) => link.url === "target.md" && link.state === "OK"),
    );
    assert.ok(
      links.some(
        (link) =>
          link.url === "https://example.invalid/" && link.state === "SKIPPED",
      ),
    );
  }
  for (const name of ["choice{a,b}.md", "#hash.md"]) {
    const result = checkLinks(dir, ["second.md", name]);
    assert.equal(result.status, 2, result.output);
    assert.match(result.stderr, /Requested-file attestation failed/);
    assert.ok(result.stderr.includes(name), result.stderr);
  }
});

test("requested-file attestation: URL decoding cannot substitute a sibling", (t) => {
  for (const [requested, decoy] of [
    ["percent%23.md", "percent#.md"],
    ["percent%2Fname.md", "percent/name.md"],
  ]) {
    const dir = createFixture(t, {
      [requested]: "# Source\n\n[missing](absent.md)\n",
      [decoy]: "# Decoy\n",
    });
    const result = checkLinks(dir, [requested]);
    assert.equal(result.status, 2, result.output);
    assert.match(result.stderr, /Requested-file attestation failed/);
    assert.ok(result.stderr.includes(requested), result.stderr);
    assert.equal(result.stdout, "");
  }
});

for (const [platform, paths, root] of [
  ["POSIX", posix, "/repo"],
  ["Windows", win32, "C:\\repo"],
]) {
  test(`requested-file identity normalization: ${platform}`, () => {
    const origin = "http://127.0.0.1:12345";
    for (const [file, encoded] of [
      ["nested/space café.md", "nested/space%20caf%C3%A9.md"],
      ["nested/#hash.md", "nested/%23hash.md"],
      ["percent%23.md", "percent%2523.md"],
    ]) {
      assert.equal(
        pageIdentity(root, `${origin}/${encoded}`, origin, paths),
        repositoryIdentity(root, file, paths),
      );
    }
    assert.notEqual(
      pageIdentity(root, `${origin}/source.md?query#fragment`, origin, paths),
      repositoryIdentity(root, "source.md?query#fragment", paths),
    );
    assert.throws(
      () => pageIdentity(root, `${origin}/bad%2Fname.md`, origin, paths),
      /ambiguous/,
    );
    assert.throws(
      () => pageIdentity(root, `${origin}/bad%00name.md`, origin, paths),
      /ambiguous/,
    );
    assert.throws(
      () => pageIdentity(root, `${origin}/bad%zz.md`, origin, paths),
      URIError,
    );
    assert.throws(
      () =>
        pageIdentity(root, "http://example.invalid/source.md", origin, paths),
      /nonlocal/,
    );
    assert.throws(
      () => repositoryIdentity(root, "../outside.md", paths),
      /outside repository/,
    );
    if (platform === "Windows") {
      assert.equal(
        repositoryIdentity(root, "nested\\file.md", paths),
        repositoryIdentity(root, "nested/file.md", paths),
      );
      assert.throws(
        () => pageIdentity(root, `${origin}/C:/outside.md`, origin, paths),
        /outside repository/,
      );
      assert.throws(
        () => pageIdentity(root, `${origin}/bad%5Cname.md`, origin, paths),
        /ambiguous/,
      );
      assert.throws(
        () => repositoryIdentity(root, "D:\\outside.md", paths),
        /outside repository/,
      );
    }
  });
}

for (const [platform, paths, root] of [
  ["POSIX", posix, "/parent/repo"],
  ["Windows", win32, "C:\\parent\\repo"],
]) {
  test(`repository boundary excludes prefix-sharing siblings (${platform})`, () => {
    const sibling = paths.resolve(root, "../repo-sibling/page.md");
    assert.throws(
      () => repositoryIdentity(root, sibling, paths),
      /outside repository/,
    );
    assert.equal(
      repositoryIdentity(root, paths.join(root, "docs", "page.md"), paths),
      paths.join("docs", "page.md"),
    );
  });

  test(`temporary target guard: ${platform} path semantics`, () => {
    const local = (path) => new URL(path, "http://127.0.0.1:1234");
    assert.doesNotThrow(() => validateLocalTarget(root, local("/"), paths));
    assert.doesNotThrow(() =>
      validateLocalTarget(
        root,
        local("/docs/a%20b.md?view=tree#heading"),
        paths,
      ),
    );
    assert.throws(
      () => validateLocalTarget(root, local("/docs%2Fpage.md"), paths),
      /ambiguous/,
    );
    const backslash = local("/docs%5Cpage.md");
    if (platform === "Windows") {
      assert.throws(
        () => validateLocalTarget(root, backslash, paths),
        /ambiguous/,
      );
      assert.throws(
        () => validateLocalTarget(root, local("/D:/docs/page.md"), paths),
        /outside repository/,
      );
    } else {
      assert.doesNotThrow(() => validateLocalTarget(root, backslash, paths));
      assert.doesNotThrow(() =>
        validateLocalTarget(root, local("/D:/docs/page.md"), paths),
      );
    }
  });
}
