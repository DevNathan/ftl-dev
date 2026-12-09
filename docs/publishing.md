# ftl-dev extension releases

A matching version tag builds one VSIX for [GitHub Releases](https://github.com/DevNathan/ftl-dev/releases), [Open VSX](https://open-vsx.org/extension/nathan-0910/ftl-dev), and [Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=nathan-0910.ftl-dev).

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

4. GitHub Actions checks the version and changelog, tests the extension, and attaches the VSIX to the GitHub Release. The Open VSX and Marketplace jobs independently publish the saved Actions artifact. Use **Re-run failed jobs** to retry a failed publication with the same artifact. Both registries skip an already-published version.

## Install

Search for `nathan-0910.ftl-dev` in VS Code or an editor that uses Open VSX. For a manual install, download a `.vsix` from [GitHub Releases](https://github.com/DevNathan/ftl-dev/releases) and choose **Install from VSIX…**.
