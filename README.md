# Repository Template

[![Repository validation](https://github.com/jamesreimer/repo-template/actions/workflows/validate.yml/badge.svg?branch=main)](https://github.com/jamesreimer/repo-template/actions/workflows/validate.yml?query=branch%3Amain)
[![Latest release](https://img.shields.io/github/v/release/jamesreimer/repo-template)](https://github.com/jamesreimer/repo-template/releases/latest)
[![License: CC0](https://img.shields.io/badge/license-CC0-blue)](LICENSE)

A reusable starting point for Git repositories, with contributor guidance and
maintained tools for common file checks. It does not prescribe an application
language, directory layout, deployment system, or organizational governance.

## Start a repository

1. Create a repository from this template or copy the files you need.
2. Replace this README with the project's purpose and usage instructions. The
   core README badges are repository validation, latest release, and license, in
   that order. Where retained, use the new repository's default-branch workflow
   and latest release for the validation and release badges, and link the license
   badge to the tracked license. Verify both badge images and click targets.
3. Review and adapt `LICENSE`, `SECURITY.md`, `CONTRIBUTING.md`, `AGENTS.md`, and
   [MAINTAINING.md](MAINTAINING.md) for the new project's actual ownership,
   reporting route, working practices, and release procedure.
4. If the repository is expected to have independent versioning or releases,
   externally meaningful compatibility or consumer transitions, or durable
   historical/evidence obligations, evaluate time-sensitive evidence needs at
   bootstrap. Identify what must be recorded while context is fresh and whether
   existing records satisfy that responsibility. Do not assume historical
   artifacts can be added later without evidence loss; choose their form based
   on the responsibility they serve.
5. Review and reset the inherited [CHANGELOG.md](CHANGELOG.md): its release
   entries describe repo-template, not your new repository's independent
   history. Remove repo-template's entries and release links. If keeping a
   changelog, retain the [Common Changelog](https://common-changelog.org/)
   convention and begin your own history at the first relevant state/release.
   Before that release, preserve notable change summaries through the
   [contribution workflow](CONTRIBUTING.md#changelog), without inventing a release.
6. Adapt the checks and ignore patterns to the project's files and requirements.
7. Configure repository permissions and branch protection on your Git host.
   For GitHub, deliberately install and verify the
   [default-branch ruleset](rulesets/README.md). Copying template files does not
   configure live rules. The supplied required job is **Repository validation**.

   Choose GitHub issue-closing relationships per issue, based on its substantive
   completion boundary. When merge completes the substantive work, use a closing
   relationship so merge closes the issue. When material completion obligations
   remain after merge, use a non-closing reference and explicitly close the issue
   when those obligations are complete. Routine housekeeping, such as branch
   cleanup, local synchronization, or workspace cleanup, does not keep an
   otherwise completed issue open merely because it happens later, unless the
   project explicitly makes it substantive. Make this distinction through PR
   relationships; repository-wide auto-close configuration is not the normal
   mechanism. This guidance does not require Agent Workflows.

8. Complete the [consumer specialization audit](#consumer-specialization-audit)
   before declaring initialization complete or handing off implementation.

The template is released under [CC0](LICENSE). Choose the appropriate license
for your project's own content deliberately.

### Consumer specialization audit

This one-time completion audit verifies that the startup instructions were
applied across the inherited repository. Reading them alone does not establish
completion. Keep this procedure available while replacing the README and
specializing the repository. For example, retrieve the inherited README with
`git show '<initial-commit>:README.md'` if it was recorded in that commit;
otherwise keep a temporary copy outside the repository until the audit is
complete. No permanent copy is required. Resolve onboarding-only guidance and
links, including the audit link in `AGENTS.md`, before handoff. Consumers own
their copies: no continuing synchronization with upstream is required.

1. Establish the scope from the inherited files and the intended final tree.
   From the repository root, use `git ls-files` to inventory tracked content,
   including nested and hidden files. Use
   `git ls-files --others --exclude-standard` to identify untracked additions;
   stage intended new files before searching. Account separately for any
   deliberately ignored inherited content with
   `git ls-files --others --ignored --exclude-standard --directory`. This lists
   ignored untracked paths, collapsing wholly untracked directories; inspect
   relevant directory contents separately. Exclude local installs
   and generated material deliberately, rather than assuming hidden or ignored
   files are irrelevant.
2. Review the inherited files for the following responsibilities, even where
   the searches below find nothing:
   - Project identity and README purpose/usage, headings, badges, links, examples,
     and repository/package names.
   - License selection, security reporting, contribution, maintenance, and
     release guidance.
   - Agent authority and the governing standards actually adopted by the project.
   - Inherited changelog history and the project's own historical evidence needs.
   - Checks, dependencies, ignore patterns, and their suitability for the project.
   - Nested documentation, including `rulesets/README.md` if inherited, and all
     other inherited files containing template-specific identity or assumptions.
   - Live repository permissions, branch protection, and other host settings
     on which inherited documentation depends, such as private vulnerability
     reporting, where applicable to the consumer's hosting model and inherited
     responsibilities. Record verification or outstanding work, since local
     files do not prove host configuration.

   Adapt, deliberately retain, or remove files according to the consumer's
   needs. Preserve reusable guidance that still applies. These are review
   responsibilities, not a mandatory file inventory or application layout.

3. Search repository-wide for potentially stale identity and instructions.
   Run these commands from the root against the final working tree after staging
   intended additions:

   ```sh
   git grep -n -I -i -F \
     -e 'repo-template' -e 'jamesreimer/repo-template' \
     -e 'Repository Template' -e 'repo-template-validation' -- .
   git grep -n -I -i -E \
     -e 'https?://|shields[.]io|badge|template|consumer|replace|adapt|example|OWNER/REPOSITORY' -- .
   ```

   Git searches tracked working-tree content, including nested files, dotfiles,
   and tracked files matching ignore patterns. The first search covers known
   inherited identities; the second surfaces repository URLs, badges, explicit
   consumer-replacement instructions, examples, and assumptions for review.
   Extend the terms with identities, URLs, placeholders, and wording discovered
   in the inherited files. Exit status 1 means no matches, not proof of completion;
   resolve search errors before relying on results.

   Results are candidates, not automatic defects. Broad terms also match valid
   project guidance and dependencies. Dependency metadata and registry URLs can
   produce substantial irrelevant matches; distinguish inherited project identity
   from ordinary dependency records. Searches can miss different wording,
   split or constructed URLs, binary content (`-I` skips it), untracked/ignored
   additions not staged, and content inside submodules. Review inherited
   non-text content and any submodule contents separately where in scope;
   file review supplies the semantic coverage that literal searches cannot.

4. Review every remaining template-specific occurrence and classify it as
   intentionally retained, with a reason, or requiring correction. Correct
   stale identity and guidance, then rerun the searches and review the final
   diff. Do not use indiscriminate search-and-replace. For example, a deliberate
   attribution linking to `jamesreimer/repo-template` may remain as provenance;
   a release command targeting that repository needs correction in a consumer.
   Resolve required corrections before declaring specialization complete.
5. Run the consumer's applicable validation and include completion evidence in
   the normal implementation handoff: the scope of inherited files reviewed;
   search commands and terms; remaining template-specific references with their
   locations and dispositions; material decisions or omissions (including any
   outstanding host configuration); validation results and limitations; and
   explicit confirmation that nested documentation was included. Identify
   unresolved work without claiming it complete. No new permanent specialization
   report is required, and passing ordinary checks alone does not establish
   specialization completeness.

## Run checks

Repository development checks require Python 3.12 or later for pre-commit and
Node.js 24.22.1 or a later Node 24 release, with npm, for the locked validation
tools. CI uses Python 3.12 and exactly Node.js 24.22.1. Consumers choose
runtime requirements for their applications and distributed scripts.
The template maintains no Python source. Consumers introducing Python source
should choose and configure their own Python tooling. Then:

```sh
npm ci --ignore-scripts
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements-dev.txt
.venv/bin/pre-commit run --all-files --show-diff-on-failure
```

On Windows, use `.venv\Scripts\python.exe` and
`.venv\Scripts\pre-commit.exe` instead. Initial setup downloads isolated hook
environments and requires network access. Link checking itself is offline.

The same pre-commit configuration runs locally and in CI. Checks may fix
whitespace or formatting; review those changes and rerun. `--all-files` checks
Git-tracked files, so stage new files before running it.

Optionally run checks when committing:

```sh
.venv/bin/pre-commit install
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for maintenance and validation details.

## What is checked

| Responsibility                                                                                 | Tool              |
| ---------------------------------------------------------------------------------------------- | ----------------- |
| Merge markers, file endings, trailing whitespace, and mixed line endings                       | pre-commit-hooks  |
| JSON and YAML syntax                                                                           | pre-commit-hooks  |
| Case-colliding paths and broken symlinks                                                       | pre-commit-hooks  |
| Recognizable private-key content                                                               | pre-commit-hooks  |
| JavaScript correctness and maintainability                                                     | ESLint            |
| Mechanical formatting of JavaScript, JSON/JSONC, YAML, and Markdown within explicit boundaries | Prettier          |
| Selected Markdown structure, syntax, and reference rules                                       | markdownlint-cli2 |
| Local Markdown link destinations and fragments                                                 | Linkinator        |
| GitHub Actions workflow syntax and expressions                                                 | actionlint        |

Private-key detection is limited; it is not a comprehensive secret scanner.
External URLs are not checked. Offline link checking does not render a website
or resolve a framework's routes. Projects with generated pages or special URL
semantics should configure checks against the appropriate source or build.

Markdown rules are selected explicitly in `.markdownlint-cli2.jsonc`. These
are editable defaults, not a claim that every flagged document is invalid
Markdown. Both ATX (`#`) and Setext headings are supported; there is no required
heading style, first heading, single-H1 rule, or prose line-length limit.

The locked Markdownlint CLI2 and markdownlint use RE2JS for `frontMatter`
expressions as part of regular-expression denial-of-service protection. See
[`package-lock.json`](package-lock.json) for the exact installed versions.
This deliberately narrows the previously supported JavaScript `RegExp` surface:
some features, including lookahead, are unsupported, even where older upstream
documentation still describes a JavaScript `RegExp`. Consumers with custom
`frontMatter` expressions must verify them and convert unsupported expressions
to supported equivalents before adopting this configuration. The root defaults do
not configure custom `frontMatter` and are unaffected by this narrowing.

Inline Markdownlint configuration comments, including rule exceptions, are
intentionally disabled with `noInlineConfig: true`. This removes the Markdown
comment configuration parsing route; it does not patch vulnerable dependencies
or disable configuration-file discovery. Consumers relying on inline exceptions
must deliberately adapt their authoring or configuration when adopting this
baseline.

One local authoring rule requires explicit closing code fences. Although
CommonMark permits implicit closure, a forgotten closer can absorb intended
prose and prevent its links from being checked. `fenced-code-closed` uses
markdownlint's existing parser tokens and reports the opening line. It does not
autofix because the intended closing position requires the author's judgment.

## Ownership and standards

This repository owns the reusable baseline. A repository created from it owns
its copy and may change its files, tooling, and defaults. There is no obligation
to maintain byte-identical files or synchronize later template revisions.

Standards have a separate role: explicitly adopted standards govern within
their assigned scope. The baseline does not override them, and a standard's
source location does not automatically confer authority over another repository.
Record the standards that actually apply in the consuming repository's existing
authority entry point and route contributors to it from `AGENTS.md`.

The [standards template library](https://github.com/jamesreimer/standards-templates)
provides adoption candidates covering architectural reasoning, standards
adoption, repository responsibility, operational execution, work identification,
naming, shared assets, and domain-specific subjects. Consider each relevant
responsibility and any existing governing standards; architectural reasoning
is not a substitute for the other subjects. Linking to the library does not
adopt its contents, and using this template does not adopt any of them.

No separate provenance document is required by this template. Keep attribution,
license notices, and dependency identities where they serve their actual purpose
or are required by applicable terms or adopted standards.

## Design choices

Established tools own their parsing and validation domains. This template ships
configuration and one tested parser-backed authoring rule, without a custom
validation engine, extension API, or generated tree snapshot. Add project tests
and domain-specific checks when the project needs them, using the existing
runner or its own build system.

Evaluate additions against a coherent responsibility, present benefit,
maintenance cost, and cost of deferral for consuming repositories. When an
artifact's purpose materially depends on contemporaneous recording, delayed
creation can permanently reduce evidence quality even if the artifact can
technically be added later. Explain what evidence would be lost or materially
degraded, how reliably it could be recovered, and the cost of reconstruction.
Git, pull requests, and issues may supply detailed evidence without preserving
all of the historical interpretation a responsibility needs.

Deferral remains appropriate when later creation preserves substantially the
same value and maintenance cost outweighs present benefit. Evidence-loss
reasoning does not justify speculative machinery or a duplicate provenance
ledger without a distinct durable responsibility. Revise defaults that obstruct
a project's requirements rather than treating their presence in the template
as proof they are necessary for every consumer.
