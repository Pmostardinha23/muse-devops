# Contributing

`main` is protected. Changes land through pull requests, never by pushing
directly to `main`.

## Workflow

1. Create a branch from `main`, for example `feat/<short-name>` or
   `fix/<short-name>`.
2. Make a small, focused change.
3. Run the local checks:

   ```bash
   npm run lint
   npm test
   ```

4. Open a pull request against `main` and fill in the template.
5. Wait for every required check to pass:
   - Lint and test (Node 20)
   - Lint and test (Node 22)
   - Docker build, smoke test and publish
   - Validate workflows and Kubernetes manifests
   - Analyze JavaScript (CodeQL)
6. Merge with squash, keeping a linear history.

## Releases and rollback

Merging to `main` publishes a container image to GHCR tagged `latest` and
`sha-<commit>`. The `sha-<commit>` tag is immutable: to roll back, redeploy
the previous `sha-<commit>` tag instead of relying on `latest`.
