# ftl-dev extension releases

A matching version tag builds both VSIX packages from the same source and attaches them to [GitHub Releases](https://github.com/DevNathan/ftl-dev/releases).

| Registry | Extension ID | Release file |
|---|---|---|
| [Open VSX](https://open-vsx.org/extension/nathan-0910/ftl-dev) | `nathan-0910.ftl-dev` | `ftl-dev-X.Y.Z.vsix` |
| [Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=nathan-0910.ftl-dev-freemarker) | `nathan-0910.ftl-dev-freemarker` | `ftl-dev-freemarker-X.Y.Z.vsix` |

## One-time publishing setup

In [Visual Studio Marketplace publisher management](https://marketplace.visualstudio.com/manage), open publisher `nathan-0910` and create a **Trusted Publishing** policy for GitHub Actions.

| Field | Value |
|---|---|
| Policy name | `ftl-dev releases` |
| Repository owner | `DevNathan` |
| Repository | `ftl-dev` |
| Workflow | `publish-extension.yml` |
| Environment | Leave blank |

The Marketplace job authenticates with [Trusted Publishing](https://code.visualstudio.com/api/working-with-extensions/publishing-extension#publish-with-github-actions-and-trusted-publishing) using a short-lived OIDC credential.

For Open VSX, set the `OVSX_PAT` GitHub Actions secret to a token with publishing access to `nathan-0910`. The Open VSX job reports a warning and skips publishing when the secret is unset.

## Release flow

1. Set `extension/package.json` to the release version. Move the release notes out of `[Unreleased]` into a dated version section in `extension/CHANGELOG.md`. Use headings such as `Added`, `Changed`, `Fixed`, and `Removed` for the changes that apply.
2. Preview the GitHub Release body with `node scripts/release-notes.mjs vX.Y.Z`, using the actual version tag. Commit and push the release preparation to `main`.
3. Create and push the matching version tag. The annotation can use the same Markdown:

   ```bash
   tag=vX.Y.Z
   notes_file="$(mktemp)"
   node scripts/release-notes.mjs "$tag" > "$notes_file" &&
     git tag -a "$tag" --cleanup=verbatim -F "$notes_file" &&
     git push origin "refs/tags/$tag"
   rm -f "$notes_file"
   ```

4. GitHub Actions checks the version and changelog, tests the extension, and attaches both VSIX packages to the GitHub Release. The Open VSX and Marketplace jobs each publish their own VSIX from the saved Actions artifact. Use **Re-run failed jobs** to retry a failed publication with the same artifact. Both registries skip an already-published version.

## Install

Search Extensions for the ID listed for your registry. For a manual install, download the corresponding VSIX and choose **Install from VSIX…**.
