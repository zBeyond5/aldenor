# GitHub Pages Publishing

If the project treats Pages as production — in Aldenor it is the public site of `main`, while staging is Cloudflare — stop and get the owner's explicit approval before any deploy step; never merge to the release branch as a shortcut.

## Preflight the permissions before promising a deploy

- Check what the connected GitHub access can actually do before you promise an end to end publish. A connected account proves sign in, not permission to create a repository, write workflow files or enable Pages.

- Treat repository creation, workflow file writes and Pages enablement as separate permissions. Do not probe them with test repositories or dummy workflow files. Attempt each only as the real step the task needs, and read the exact error before choosing a workaround.

- Ask the user to create the empty repository when creation returns a permission error such as 403. Give the exact name and visibility you agreed, then verify access to that repository with a read before uploading anything.

- Ask the user to set the Pages source to GitHub Actions in the repository settings before the first deploy runs. A workflow token may not be able to create the Pages site, and a deploy that fails for that reason looks like a code failure until you read the run log.

- Hand the user the exact workflow file content, its path under `.github/workflows/` and the branch it belongs on when the connector rejects workflow writes. Tell them to switch to that branch in the web editor before editing, because committing a workflow to the wrong branch silently leaves the intended branch without CI.

- Batch the manual steps into one short list in the order they must happen. Repository first, then repository selection for the app, then the Pages source, then the workflow commit, so the user makes one trip through the settings instead of three.

## Prepare a workflow that can pass on the runner

- Pin the runner image instead of floating on the latest label when the workflow installs browser binaries. In one setup observed in December 2026, Playwright 1.55 had no chromium headless shell build for the newest Ubuntu runner and every run failed at install, while pinning the test job to `ubuntu-24.04` fixed it.

- Install Node dependencies from the lockfile with `npm ci`, and browsers with `npx playwright install --with-deps --only-shell chromium` when tests run headless without a `channel`; if the config sets `channel: 'chromium'`, install the full browser instead. Recheck runner label, Playwright version and supported OS list together — pinning `ubuntu-24.04` was a December 2026 workaround, not a permanent rule.

- Run the same test and build commands locally before pushing, and report the counts. A green local run separates code failures from runner and permission failures when the first Actions run goes red.

- Keep the deploy job dependent on the test job, and deploy only from the branch the user approved for the public site. Work on a feature branch stays unpublished until the user decides to merge.
- Give the deploy job exactly what Pages requires and nothing more: `permissions: { contents: read, pages: write, id-token: write }`, `needs` on the build job, and `environment: github-pages`. Use `configure-pages`, `upload-pages-artifact` and `deploy-pages` from the official docs; recheck their current majors instead of copying versions from memory.
- Default the workflow `GITHUB_TOKEN` to read-only and raise scopes per job. Pin third-party actions to a full commit SHA (version in a comment), or adopt the workflow dependency lockfile when available; a tag is mutable and can be repointed.
- Serialize deploys with a `concurrency` group for the Pages environment and `cancel-in-progress: false`, so an older run cannot overwrite a newer publish.
- On a project site the app is served under `/<repo>/`, not `/`. Build with that base path (or relative asset URLs) and verify at least one JS/CSS asset returns 200 on the live URL, not just the HTML marker.
- Check the hard limits before promising: published site ≤ 1 GB, deployment timeout 10 minutes. Private-repository Pages and Actions minutes may require a paid plan — confirm the plan before promising a free publish.

- Preserve any pre migration or known good copy the user asked to keep untouched, and verify it byte for byte after the first upload when identity matters. Say plainly when a later intentional change replaces that identity check with build and parity tests.

## Verify the remote branch is complete

- Verify the checkout actually has the remote before any unattended or scheduled publish, with `git remote -v` in that exact working copy. In December 2026 a scheduled push failed with no repository at origin while the staging deploy succeeded, leaving the remote branch two deliveries behind the test link.

- Treat a snapshot push as exactly the selected files and nothing more. It carries no local Git history and no deletions, so a manifest built from a partial folder publishes a partial branch that still looks like a successful push.

- Build the manifest from the full tracked and unignored tree, then list the remote tree at the pushed commit and confirm every directory the runtime imports is present. In December 2026 a published branch was missing its core rules directory and CI failed on module resolution while local tests stayed green.

- Compare branch ancestry before integrating or publishing a long lived branch. A branch a few commits ahead and many behind another needs selective integration first, or the publish silently drops the newer work.

- Validate a clean checkout equivalent to CI, with no local files helping it pass. Then read the CI result at the exact pushed commit before calling the branch published, and say CI is unconfirmed when no checks are shown for that commit.

- Confirm the remote ref after pushing, for example with `git ls-remote origin <branch>`, and compare it with the local commit before claiming the branch is published. An earlier claimed push and a later failed one can disagree, and only the remote ref settles which state is real.

## Publish and verify the live page

- Read the Actions run result before telling the user the site updated. A pushed commit is not a deploy, and a failed test or deploy job leaves the old version serving.

- Verify the live URL itself for a visible marker of the new version, such as a new control, label or version string. Checking only that the page loads cannot distinguish the new build from the cached old one.

- Allow a bounded CDN propagation delay after a green deploy before diagnosing a missing change: check the deployment status first, then verify with a cache-busting URL and a declared wait limit. An unbounded wait and a premature diagnosis are both failure modes.
- If the live check fails, redeploy the last known-good artifact or commit before debugging forward; a broken public page is the incident, the cause is the follow-up.

- Tell the user exactly where to look for the change and how to force a fresh load when they test. Name the screen and control rather than asking them to hunt for a difference.

- Report the run outcome, the live check and any step still waiting on the user as separate facts. Never merge them into a single claim that publishing is done.

## Recover from the failures that recur

- Read the failing job log line before changing anything when a run goes red. The same red run can mean an unsupported runner image, a missing Pages source or a real test failure, and each has a different fix.

- Check which branch received the workflow commit when CI does not run at all. A workflow on another branch produces no runs and no error, which reads as a broken pipeline.

- Ask the user for the one manual step only they can do, with the exact clicks, instead of retrying a permission error through another route. Retrying a 403 does not change the permission.

## Available connectors

- [GitHub](/opt/hatch/connectors/github/CONNECTOR.md) for repository reads, file pushes, commits and pull requests through the connected account.

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [GitHub Pages documentation](https://docs.github.com/en/pages) for current Pages sources, limits and custom domain rules. Carry the repository name and chosen source into `browser.browse` only when a settings step needs the live site, and verify the setting there rather than from search results.

- [GitHub Actions documentation](https://docs.github.com/en/actions) for runner images, workflow syntax and Pages deploy actions. Verify runner labels and action versions there when a run fails on the environment rather than the code.

## Alternatives for better results

- Publish from a branch folder instead of Actions when the site needs no build step and the user wants fewer moving parts. Choose Actions when tests must gate the deploy or a build produces the served files.

- Keep a local preview or artifact build as the test link while Pages permissions are sorted out. The user can judge the change itself without waiting on repository settings.
