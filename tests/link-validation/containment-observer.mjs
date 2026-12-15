// Test-only preload observer; never imported by the production CLI.
// Records HTTP requests reaching local http.Server instances and filesystem
// operations resolving lexically or canonically outside LINK_OBSERVE_ROOT
// within LINK_OBSERVE_PARENT.
import { Buffer } from "node:buffer";
import fs from "node:fs";
import fsp from "node:fs/promises";
import http from "node:http";
import { syncBuiltinESMExports } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rawAppendFileSync = fs.appendFileSync.bind(fs);
const rawRealpathSync = fs.realpathSync.bind(fs);

const observeParent = process.env.LINK_OBSERVE_PARENT
  ? rawRealpathSync(process.env.LINK_OBSERVE_PARENT)
  : "";
const observeRoot = process.env.LINK_OBSERVE_ROOT
  ? rawRealpathSync(process.env.LINK_OBSERVE_ROOT)
  : "";
const logFile = process.env.LINK_OBSERVE_LOG || "";
const recordedInRootFs = new Set();
const contentReads = new Set([
  "readFile",
  "readFileSync",
  "readdir",
  "readdirSync",
  "createReadStream",
]);
const opens = new Set(["open", "openSync"]);

function record(event) {
  if (!logFile) return;
  rawAppendFileSync(logFile, `${JSON.stringify(event)}\n`);
}

function isOutside(base, candidate) {
  const rel = path.relative(base, candidate);
  return (
    rel === ".." || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)
  );
}

function resolveCanonicalAncestor(targetPath) {
  let current = targetPath;
  for (;;) {
    try {
      return rawRealpathSync(current);
    } catch (error) {
      const parent = path.dirname(current);
      if (
        (error.code !== "ENOENT" && error.code !== "ENOTDIR") ||
        parent === current
      ) {
        return null;
      }
      current = parent;
    }
  }
}

function classifyPath(target) {
  if (!observeParent || !observeRoot) return null;
  let str;
  if (typeof target === "string") {
    str = target;
  } else if (target instanceof URL && target.protocol === "file:") {
    str = fileURLToPath(target);
  } else if (Buffer.isBuffer(target)) {
    str = target.toString("utf8");
  } else {
    return null;
  }
  const resolved = path.resolve(str);
  const relParent = path.relative(observeParent, resolved);
  if (
    !relParent ||
    relParent === ".." ||
    relParent.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relParent)
  ) {
    return null;
  }
  if (isOutside(observeRoot, resolved)) {
    return { scope: "outside", resolved, relFromParent: relParent };
  }
  const canonical = resolveCanonicalAncestor(resolved);
  if (canonical && isOutside(observeRoot, canonical)) {
    return {
      scope: "outside",
      resolved: canonical,
      relFromParent: path.relative(observeParent, canonical),
    };
  }
  return { scope: "in-root" };
}

function wrapFs(obj, opNames, prefix) {
  for (const op of opNames) {
    const orig = obj[op];
    if (typeof orig !== "function") continue;
    const access = contentReads.has(op)
      ? "content"
      : opens.has(op)
        ? "open"
        : "metadata";
    obj[op] = function wrapped(...args) {
      const hit = classifyPath(args[0]);
      if (hit?.scope === "outside") {
        record({
          kind: "fs",
          access,
          op: `${prefix}.${op}`,
          resolved: hit.resolved,
          relFromParent: hit.relFromParent,
        });
      } else if (hit?.scope === "in-root" && !recordedInRootFs.has(access)) {
        recordedInRootFs.add(access);
        record({ kind: "fs-in-root", access });
      }
      return orig.apply(this, args);
    };
  }
}

wrapFs(
  fsp,
  ["stat", "lstat", "readFile", "readdir", "open", "access", "realpath"],
  "fs.promises",
);
wrapFs(
  fs,
  [
    "stat",
    "lstat",
    "readFile",
    "readdir",
    "open",
    "access",
    "realpath",
    "createReadStream",
    "statSync",
    "lstatSync",
    "readFileSync",
    "readdirSync",
    "openSync",
    "accessSync",
    "realpathSync",
  ],
  "fs",
);
syncBuiltinESMExports();

const origEmit = http.Server.prototype.emit;
http.Server.prototype.emit = function wrappedEmit(event, ...args) {
  if (event === "request" && args[0]) {
    const req = args[0];
    record({
      kind: "http",
      method: req.method,
      url: req.url,
    });
  }
  return origEmit.call(this, event, ...args);
};
