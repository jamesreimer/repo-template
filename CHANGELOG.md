# Changelog

## [5.0.0] - 2026-12-28

### Changed

- **Breaking:** Replace `eslint-tooling` with `routine-tooling` and narrow `@eslint/*` to an explicit `@eslint/js` entry. Group eligible minor and patch version updates for Prettier and selected parsers that previously received separate proposals. Update references to the old group name and adapt the allowlist to the consuming repository’s dependencies and review needs ([`d12acaa`](https://github.com/jamesreimer/repo-template/commit/d12acaaeb91eef785e421e3d9c41b0ff760eed7a), [#130](https://github.com/jamesreimer/repo-template/pull/130)).
- Update Marked from 18.4.1 to 18.4.4 and Prettier from 3.10.2 to 3.10.3. Update Markdownlint CLI2 from 0.24.2 to 0.25.0 and its locked js-yaml dependency from 5.5.0 to 5.5.1 ([`5bafb2f`](https://github.com/jamesreimer/repo-template/commit/5bafb2f5be66cbc31603a9c84dcb574bbc4953c7), [#131](https://github.com/jamesreimer/repo-template/pull/131), [`babd127`](https://github.com/jamesreimer/repo-template/commit/babd1271d5d6669ce82ce4fc407e3af94eb323dd), [#119](https://github.com/jamesreimer/repo-template/pull/119)).

### Added

- Review open Dependabot PRs during issue triage and before preparing a release. Track security issues without a usable fix, deliberate deferrals and updates that need further changes in durable issues ([`d12acaa`](https://github.com/jamesreimer/repo-template/commit/d12acaaeb91eef785e421e3d9c41b0ff760eed7a), [#130](https://github.com/jamesreimer/repo-template/pull/130)).

## [4.1.0] - 2026-12-27

### Changed

- Check materially affected documentation during contribution and applicable review. Verify public guidance and promised distribution contents during exact-commit release qualification ([`6dedd87`](https://github.com/jamesreimer/repo-template/commit/6dedd87389b4f1e9f558558266a34fb5c777b033), [#127](https://github.com/jamesreimer/repo-template/pull/127)).
- Use repository validation, latest release, and license as the core README badges. Clarify repository development tooling and point readers to the lockfile for exact Markdownlint versions ([`6dedd87`](https://github.com/jamesreimer/repo-template/commit/6dedd87389b4f1e9f558558266a34fb5c777b033), [#127](https://github.com/jamesreimer/repo-template/pull/127)).

## [4.0.2] - 2026-12-27

_The corrected [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) affected range excludes the unchanged `glob@13.0.7`._

### Fixed

- Resolve [GHSA-wp8c-jm64-5g84](https://github.com/advisories/GHSA-wp8c-jm64-5g84) in repository validation by refreshing the locked parser dependencies to use `parse5@8.1.1` ([#123](https://github.com/jamesreimer/repo-template/pull/123)).
- Resolve the six Domutils advisories in repository validation by updating to `domutils@4.1.0` ([#125](https://github.com/jamesreimer/repo-template/pull/125)).

## [4.0.1] - 2026-12-21

### Changed

- Select the intended UTC publication date at changelog finalization, default to the earliest feasible day, and require explicit recovery authorization if the date changes after the release tag is pushed ([`1164645`](https://github.com/jamesreimer/repo-template/commit/11646454741542e446e9c5cc842f411be7a0f817), [#117](https://github.com/jamesreimer/repo-template/pull/117)).

## [4.0.0] - 2026-12-17

_The unsuppressed npm audit reports six affected-package entries (two moderate and four low) covering five advisories. The [owner's v4.0.0 disposition](https://github.com/jamesreimer/repo-template/issues/105#issuecomment-7759146383) covers the four [Linkinator-path advisories](https://github.com/jamesreimer/repo-template/issues/105) within this template's existing offline local Markdown development validation and retains the existing bounded [KaTeX disposition](https://github.com/jamesreimer/repo-template/issues/64) for ordinary Markdown linting. The findings remain open. Consumers must assess their own dependency graphs and exposure._

### Changed

- **Breaking:** Require Python 3.12 or later and pre-commit 4.7.0 for repository development tooling. Select a supported interpreter and recreate the tooling virtual environment. Application and distributed-script runtimes remain consumer decisions ([`579b4c9`](https://github.com/jamesreimer/repo-template/commit/579b4c9e50a8436d342e09a882aee015e53a2119), [#112](https://github.com/jamesreimer/repo-template/pull/112)).
- Run weekly Dependabot checks for GitHub Actions, pip, and npm. Group minor and patch updates for setup actions and ESLint tooling, keep major and security updates separate, and document optional host-side branch cleanup while preserving maintainer authorization for merges ([`1edd307`](https://github.com/jamesreimer/repo-template/commit/1edd307f3f9b543a5581db150a8807fea9114d6a), [#98](https://github.com/jamesreimer/repo-template/pull/98)).
- Update check-only formatting to Prettier 3.10.2. Review and apply any formatting differences deliberately when adopting the update ([`1129d3d`](https://github.com/jamesreimer/repo-template/commit/1129d3d7f63c567840dc15a1ea4bf1c29a782552), [#109](https://github.com/jamesreimer/repo-template/pull/109)).

### Fixed

- **Breaking:** Correct a local Markdown link-validation false pass in which an encoded link to a prefix-sharing sibling outside the repository could validate as OK. Reject ambiguous or lexically out-of-root local link targets before making a request. Some previously accepted in-root links that use encoded separators now fail; use ordinary `/` separators between path components and encode characters such as spaces within each component ([`aabeaa1`](https://github.com/jamesreimer/repo-template/commit/aabeaa1e8c44b82639d73d8ef5f280052966444f), [#113](https://github.com/jamesreimer/repo-template/pull/113)).
- **Breaking:** Require initial Markdown inputs, local targets, and implicit directory indexes to resolve inside the repository in stable checkouts, so validation no longer depends on outside-resolving symbolic links. Preserve in-repository symbolic links and validate external content separately or move it into the repository. The preflight is not filesystem isolation: canonicalization may inspect metadata, and concurrent replacement races, hard links, mount aliases, and unverified native Windows and junction behavior limit the guarantee ([`e7cd851`](https://github.com/jamesreimer/repo-template/commit/e7cd851fc5c38705f6ef5849d6ad0887a778097e), [#114](https://github.com/jamesreimer/repo-template/pull/114)).
- Fix ESLint tooling advisories by updating ESLint to 10.17.0, cross-spawn to 7.1.2, and both ESLint-owned minimatch resolutions to 11.0.13 ([`675653e`](https://github.com/jamesreimer/repo-template/commit/675653eabed3b104c5321fbe5fbc8edaf73d3b96), [#106](https://github.com/jamesreimer/repo-template/pull/106)).
- Refresh Linkinator's glob resolution to 13.0.7 to address GHSA-3g3m-2fjr-6pw4. The four remaining Linkinator-path advisories stay tracked in [#105](https://github.com/jamesreimer/repo-template/issues/105) ([`f5fe305`](https://github.com/jamesreimer/repo-template/commit/f5fe30541f414ac7c8d108f613961b160198d9f6), [#107](https://github.com/jamesreimer/repo-template/pull/107)).
- Fix the RE2JS denial-of-service advisory in Markdown validation by updating Markdownlint CLI2 to 0.24.2, Markdownlint to 0.42.2, and RE2JS to 2.9.1 ([`f7ee4bf`](https://github.com/jamesreimer/repo-template/commit/f7ee4bf4ddea631d673317a399034233569ce2dd), [#104](https://github.com/jamesreimer/repo-template/pull/104)).
- Update the Marked renderer to 18.4.1 for parser fixes while retaining shared rendering, front-matter handling, and exact-file checks ([`19f643f`](https://github.com/jamesreimer/repo-template/commit/19f643f24022534f6cdfaac560eb32c44d0f2bad), [#108](https://github.com/jamesreimer/repo-template/pull/108)).

## [3.0.0] - 2026-10-25

_KaTeX 0.16.47 retains the low-severity [GHSA-238p-pmpm-9mq7](https://github.com/advisories/GHSA-238p-pmpm-9mq7) finding, tracked in [#64](https://github.com/jamesreimer/repo-template/issues/64); this is not a clean npm audit. The [braces advisory](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm) was withdrawn, not patched: braces 3.0.3 remains installed, with the changed-evidence disposition recorded in [#62](https://github.com/jamesreimer/repo-template/issues/62)._

### Changed

- **Breaking:** Require Node.js `>=24.22.1 <25` for repository development tooling instead of exactly 24.18.1, retaining strict install-time engine enforcement and pinning CI to 24.22.1; update older tooling runtimes when adopting, independently of the consumer application's runtime ([`6f65136`](https://github.com/jamesreimer/repo-template/commit/6f65136c3e4b15e812c30946ea9a5d5edd216957), [#86](https://github.com/jamesreimer/repo-template/pull/86))
- **Breaking:** Disable inline Markdownlint configuration comments, including rule exceptions, with `noInlineConfig: true`; adapt authoring or configuration deliberately, and retain native configuration-file discovery and literal-filename validation ([`8fc4450`](https://github.com/jamesreimer/repo-template/commit/8fc445054a7f8dedc06ff2a7623e07434fe338ce), [#85](https://github.com/jamesreimer/repo-template/pull/85))
- **Breaking:** Adopt Markdownlint CLI2 0.24.0 and markdownlint 0.42.0 with RE2JS denial-of-service protection, narrowing custom `frontMatter` expressions from the previous JavaScript RegExp surface; verify and convert unsupported constructs such as lookahead before adoption, while root defaults remain unaffected ([`6f65136`](https://github.com/jamesreimer/repo-template/commit/6f65136c3e4b15e812c30946ea9a5d5edd216957), [#86](https://github.com/jamesreimer/repo-template/pull/86))
- Update Marked to 18.1.0 within the existing Linkinator integration, preserving the tested hooked HTML and local-link behavior ([`e69e840`](https://github.com/jamesreimer/repo-template/commit/e69e84047bccd2b70d90ceca4b5be077f043812b), [#84](https://github.com/jamesreimer/repo-template/pull/84))

### Fixed

- Resolve Linkinator's supported Undici dependency to 8.12.3 to address EventSource memory exhaustion, SRI token handling, and excessive content-encoding denial of service; reconcile consumer lockfiles deliberately and rerun validation ([`dcd7c90`](https://github.com/jamesreimer/repo-template/commit/dcd7c902a7ad91a7a5491d09174b6581c0b679ec), [#87](https://github.com/jamesreimer/repo-template/pull/87))
- Remediate supported markdown-it and smol-toml dependency findings through the Markdownlint CLI2 update and locked versions 15.0.3 and 1.9.1 respectively; preserve existing validation guards and reassess remaining findings separately ([`6f65136`](https://github.com/jamesreimer/repo-template/commit/6f65136c3e4b15e812c30946ea9a5d5edd216957), [#86](https://github.com/jamesreimer/repo-template/pull/86))

## [2.0.0] - 2026-10-10

_Known dependency advisories, including a high-severity `braces` advisory, remain under bounded, repository-specific risk acceptance in [#62](https://github.com/jamesreimer/repo-template/issues/62) and [#64](https://github.com/jamesreimer/repo-template/issues/64); the filename mitigation below does not patch dependencies or establish a clean npm audit._

### Changed

- **Breaking:** Require exactly Node.js 24.18.1 instead of `>=22.19.0`, install Markdown validation from the root npm lockfile with `npm ci --ignore-scripts`, and carry `.npmrc` with `engine-strict=true` so a Node engine mismatch fails installation instead of only warning; retain pre-commit orchestration, but replace its separate Markdown Node environment with install-time engine enforcement and subsequent execution through system `node` on PATH ([`083a106`](https://github.com/jamesreimer/repo-template/commit/083a10635c62e8544a0054f39661081fc6f7ef8d), [#75](https://github.com/jamesreimer/repo-template/pull/75))
- Clarify same-PR changelog preparation, durable references across merge methods, and reviewed corrections when the intended UTC publication date changes, while preserving release-delta verification and separate publication authorization ([`7525159`](https://github.com/jamesreimer/repo-template/commit/75251599d49baa89f8f9b2bdf2347b4c8682c903), [#58](https://github.com/jamesreimer/repo-template/pull/58))
- Choose GitHub issue-closing relationships according to substantive completion, distinguishing material post-merge obligations from routine housekeeping ([`1689599`](https://github.com/jamesreimer/repo-template/commit/16895990a2139747bba0d8a6622948e61b93e381), [#54](https://github.com/jamesreimer/repo-template/pull/54))

### Added

- **Breaking:** Add ESLint correctness checks and check-only Prettier formatting for JavaScript, JSON/JSONC, YAML, and Markdown, rejecting previously accepted files; adopt the dependencies and configuration together, review explicit formatting exclusions, and preserve Markdown prose wrapping and embedded examples ([`eb56488`](https://github.com/jamesreimer/repo-template/commit/eb56488ce1adc54ab7c51ac05d9cc67c4463b87a), [#76](https://github.com/jamesreimer/repo-template/pull/76))
- Require a repository-wide consumer specialization audit and completion evidence in the initialization handoff, including nested documentation and applicable live host settings; keep the procedure accessible while replacing the inherited README, without requiring a permanent report or ongoing upstream synchronization ([`4b91cc8`](https://github.com/jamesreimer/repo-template/commit/4b91cc8f79caf0d3eaba714d731604faee786735), [#78](https://github.com/jamesreimer/repo-template/pull/78))

### Removed

- **Breaking:** Remove Ruff Python linting and formatting, including Python code-block formatting, TOML syntax checking, and Python source/cache ignore defaults; retain Python for pre-commit and require consumers needing Python or TOML validation to select their own tooling ([`52dda02`](https://github.com/jamesreimer/repo-template/commit/52dda025a5bcd115eec9cfce274f1b6882ded167), [#67](https://github.com/jamesreimer/repo-template/pull/67))

### Fixed

- **Breaking:** Fail local-link validation when Linkinator cannot attest that the exact requested Markdown files were scanned, preventing glob or URL interpretation from producing false-green results; retain fail-closed limitations for some legal filenames documented in [#70](https://github.com/jamesreimer/repo-template/issues/70) ([`e58492c`](https://github.com/jamesreimer/repo-template/commit/e58492cd515091d38e2c47652eac98e78c497866), [#71](https://github.com/jamesreimer/repo-template/pull/71))
- Pass pre-commit Markdown filenames literally to Markdownlint so glob-like names are linted without filename-driven brace expansion; adopt the hook and adapter together, and assess manually supplied or configured globs separately ([`cf97424`](https://github.com/jamesreimer/repo-template/commit/cf974244a9e1c288b29d5d0444a14e5a5349cfc1), [#60](https://github.com/jamesreimer/repo-template/pull/60))

## [1.3.0] - 2026-09-29

### Added

- Add a Common Changelog history with supported backfill, independent consumer-history reset guidance, contribution-time summaries and PR prompting, and release preparation with UTC dates ([`f38ea7e`](https://github.com/jamesreimer/repo-template/commit/f38ea7e2b46769903f6653cf52d06021de3a6e5c), [#49](https://github.com/jamesreimer/repo-template/pull/49))

### Fixed

- Account for deferral cost and evidence loss in bootstrap/addition decisions, and require contemporaneous recording when delay weakens historical interpretation ([`4af4136`](https://github.com/jamesreimer/repo-template/commit/4af413673f24c1a367e08a546ee8fabd65b5d76b), [#47](https://github.com/jamesreimer/repo-template/pull/47))

## [1.2.1] - 2026-09-23

### Changed

- Use the complete version tag as the default GitHub Release title and verify it after publication ([`de0fd92`](https://github.com/jamesreimer/repo-template/commit/de0fd9206cf0448d50e0dd0f58f858eea46697ad), [#44](https://github.com/jamesreimer/repo-template/pull/44))

## [1.2.0] - 2026-09-23

### Added

- Add an installable default-branch ruleset requiring up-to-date, validated squash PRs and resolved review conversations, with deliberate installation and verification guidance ([`90d3b5a`](https://github.com/jamesreimer/repo-template/commit/90d3b5a6324bfcff6e9bb1b24de02d3677b73f93), [#42](https://github.com/jamesreimer/repo-template/pull/42))

## [1.1.0] - 2026-09-23

### Added

- Add release-maintenance guidance covering version selection, immutable annotated tags, exact local and remote tag verification, and authorized publication ([`4f848f2`](https://github.com/jamesreimer/repo-template/commit/4f848f29e9021a9f9b19a81a3a83436113880d97), [#39](https://github.com/jamesreimer/repo-template/pull/39))

## [1.0.2] - 2026-09-21

### Changed

- Simplify the link regression contract documentation and remove unused fixture metadata while preserving active coverage; update the contract and digest-pinned runner together when adopting ([`b79d8d0`](https://github.com/jamesreimer/repo-template/commit/b79d8d0f14b26a2c6414a016b9501853e68f4670), [#36](https://github.com/jamesreimer/repo-template/pull/36))

## [1.0.1] - 2026-09-21

### Fixed

- Accept local directory links without requiring `index.html`, while still rejecting missing directories; use explicit files when fragment validation is needed ([`4877171`](https://github.com/jamesreimer/repo-template/commit/4877171f3a45ed98645e8be7af8fa5e32e5b6a90), [#32](https://github.com/jamesreimer/repo-template/pull/32))

## [1.0.0] - 2026-09-20

_First stable adoption baseline._

[5.0.0]: https://github.com/jamesreimer/repo-template/releases/tag/v5.0.0
[4.1.0]: https://github.com/jamesreimer/repo-template/releases/tag/v4.1.0
[4.0.2]: https://github.com/jamesreimer/repo-template/releases/tag/v4.0.2
[4.0.1]: https://github.com/jamesreimer/repo-template/releases/tag/v4.0.1
[4.0.0]: https://github.com/jamesreimer/repo-template/releases/tag/v4.0.0
[3.0.0]: https://github.com/jamesreimer/repo-template/releases/tag/v3.0.0
[2.0.0]: https://github.com/jamesreimer/repo-template/releases/tag/v2.0.0
[1.3.0]: https://github.com/jamesreimer/repo-template/releases/tag/v1.3.0
[1.2.1]: https://github.com/jamesreimer/repo-template/releases/tag/v1.2.1
[1.2.0]: https://github.com/jamesreimer/repo-template/releases/tag/v1.2.0
[1.1.0]: https://github.com/jamesreimer/repo-template/releases/tag/v1.1.0
[1.0.2]: https://github.com/jamesreimer/repo-template/releases/tag/v1.0.2
[1.0.1]: https://github.com/jamesreimer/repo-template/releases/tag/v1.0.1
[1.0.0]: https://github.com/jamesreimer/repo-template/releases/tag/v1.0.0
