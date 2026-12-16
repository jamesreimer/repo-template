# Local link regression contract

Run `npm ci --ignore-scripts`, then `npm run test:links`. The ordinary pre-commit
run also runs this suite. Tests materialize synthetic fixture strings in temporary
directories and verify their bytes after validation; no repository content is
rewritten or mirrored.

`contract.json` defines 63 local-link and Markdown authoring cases. The test
runner verifies its SHA-256 digest before executing the cases; intentional
fixture changes must update the pinned digest in `tests/link-validation.test.mjs`.
`expected_local` controls Linkinator acceptance and `expected_lint` controls
Markdownlint acceptance. Every discovered HTTP/HTTPS URL must be skipped.

Linkinator is the sole owner of local fragment validity. Markdownlint retains
Markdown authoring rules and does not independently validate fragments: only
MD051 is disabled. The `dual-name-same` fixture remains positive coverage for
Linkinator accepting the legacy name on an anchor with both `id` and `name`.
The `same-metadata-phantom` fixture remains negative coverage for Linkinator
rejecting a phantom metadata anchor through front-matter isolation. Both expect Markdownlint acceptance; Linkinator checks their fragments.

Additional controls cover single-key metadata, native false-green behavior,
disabled hooks, separate Marked instances, duplicate registration, independent
CLI repeatability, and original filenames in batch diagnostics. The test-only
Node module hooks use public loader APIs to disable our hook or resolve it to a
separate Marked module instance. They do not patch dependencies or add fragment
matching. These controls are never imported by the production entry point.

Additional regression cases exercise directory destinations.
They cover relative, trailing-slash, empty, nested, parent-relative, encoded,
spaced, and query-bearing destinations; missing directories; file and fragment
regressions; and outside-root paths. Native controls demonstrate the default
404 and the public `directoryListing` option's successful response. Index HTML
fragments remain Linkinator-owned; generated listings have no native fragment
validation. Each directory case checks source bytes and external-link exclusion.

The permanent containment tests check acceptance of valid in-root links and
failure for out-of-root targets, including encoded traversal toward
prefix-sharing sibling directories. They assert attributed non-`OK` link
outcomes, unchanged sibling bytes, and zero outside-root filesystem access
(observed through test-only `containment-observer.mjs`), independently of
whether the wrapper or Linkinator rejects the target.

The temporary Linkinator 8.1.0 guard checks same-origin URL paths before
requests, including redirects, through `linksToSkip`. Its tests are labeled
`temporary target guard` and verify pre-request HTTP blocking alongside
guard-specific `blockedTargets` and `parent` diagnostics. It rejects ambiguous
decoded separators, including some in-root spellings. Use ordinary `/`
separators between path components. The guard provides lexical URL-path
containment.

A separate physical preflight resolves paths against the canonical checkout
root. It checks initial files, local link targets, and implicit directory
indexes. Working file and directory aliases inside the repository remain valid.
Missing targets still reach Linkinator for diagnostics when their nearest
existing ancestor resolves inside the checkout.

The preflight follows Linkinator 8.1.0's serving rules: decode and join URL
path segments, use `index.html` for trailing slashes, and recheck a directory
redirect before following it. Clean-URL fallback to an HTML file is disabled.
When upgrading Linkinator or changing serving options, verify the resulting
URL-to-file mapping and redirect behavior against the containment tests.

The preflight uses Linkinator's public async skip callback. Linkinator opens
the path after the check, so this control applies to stable checkouts.
Concurrent replacement, hard links, and mount aliases require a separate
isolation policy. Canonicalization may inspect filesystem metadata.
The test observer distinguishes metadata calls, handle opens, and content or
directory-entry read calls, and canonicalizes observed paths (or their nearest
existing ancestor) so accesses through symlinks resolving outside the checkout
are classified outside the repository. Positive controls confirm the observer
sees in-root metadata and content reads, while physical-containment tests
verify outside-resolving file, directory, implicit-index, redirect, and initial
input aliases fail with no blocked HTTP request and no outside content reads or
handle opens (distinguished from permitted preflight metadata inspection).

A `blockedTargets` entry makes the command fail even if Linkinator labels the
link `SKIPPED`. Match the target to its entry in `result.links` for the source
file in `parent` when Linkinator reports one. Offline external skips do not
create `blockedTargets` entries.

To qualify a published upstream fix, remove the guard and its temporary tests
together in the candidate, then run the permanent containment tests and full
regression contract unchanged. Retire the guard only after the results are
reviewed. Keep initial-file attestation, offline checks and metadata validation.

`tools/check-links.mjs` is a process entry point only. Each startup writes a tiny
synthetic single-key YAML document in a temporary directory and asks Linkinator
to validate its known body and metadata fragment references. The required outcome
is exactly one missing metadata fragment on a successfully rendered document.
Native Marked incorrectly accepts that fragment. Any other startup outcome exits
nonzero before repository inputs are checked. This verifies effective integration
without assuming a particular package-manager layout or importing private code.

The wrapper configures the public shared Marked instance once per process.
Other in-process consumers would share its configuration; no reusable checker
API is offered. Duplicate registration is tested only as a corruption control,
not an endorsed execution model. Indirect targets may render twice; this is
accepted and is not optimized.

Link diagnostics retain original filenames and display text. Linkinator does
not promise Markdown line/column positions. YAML snippets use metadata-relative
positions; malformed files remain named as failed local results. The batch
regression test verifies that both original failing filenames are reported.
