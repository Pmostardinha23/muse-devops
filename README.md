# muse-devops

[![CI](https://github.com/Pmostardinha23/muse-devops/actions/workflows/ci.yml/badge.svg)](https://github.com/Pmostardinha23/muse-devops/actions/workflows/ci.yml)
[![CodeQL](https://github.com/Pmostardinha23/muse-devops/actions/workflows/codeql.yml/badge.svg)](https://github.com/Pmostardinha23/muse-devops/actions/workflows/codeql.yml)

DevOps portfolio by **Pedro Mostardinha** — Kubernetes, Docker, CI/CD with GitHub Actions, observability and progressive delivery.

A small Node.js backend-checks API with no runtime dependencies, built to demonstrate the full delivery path: code, tests, container, Kubernetes probes and automated validation pipelines.

## What it does

| Endpoint | Method | Description |
|---|---|---|
| `/` | GET | Service information and endpoint list |
| `/health` | GET | Liveness check — is the process alive? |
| `/ready` | GET | Readiness check — should traffic be sent here? Returns `503` when a check fails |
| `/api/checks` | GET | Detailed backend checks: process, system, config, disk and an optional dependency |
| `/metrics` | GET | Prometheus-style metrics: uptime, request count, memory |
| `/api/validate` | POST | Example payload validation with clear field errors |

Backend checks cover:

- **Process** — Node version, uptime, memory usage
- **System** — CPU count, load average, free/total memory
- **Config** — validates `PORT`, `NODE_ENV` and `DEPENDENCY_URL`; the app refuses to start on invalid config
- **Disk** — free/total space on the working directory
- **Dependency** — when `DEPENDENCY_URL` is set, verifies it with a 2-second timeout; otherwise reported as `skipped`

## Run locally

Requires Node.js 20 or newer. There are no dependencies to install.

```bash
npm start
curl http://127.0.0.1:3000/health
curl http://127.0.0.1:3000/api/checks
```

Validate a payload:

```bash
curl -X POST http://127.0.0.1:3000/api/validate \
  -H 'content-type: application/json' \
  -d '{"name":"Pedro","email":"pedro@example.pt","age":31}'
```

## Run with Docker

```bash
docker run --rm -p 3000:3000 ghcr.io/pmostardinha23/muse-devops:latest
```

Or build it yourself:

```bash
docker build -t muse-devops .
docker run --rm -p 3000:3000 muse-devops
```

The image runs as the non-root `node` user, defines a `HEALTHCHECK` against `/health`, and removes npm and corepack from the final image: the app has no runtime dependencies, so the package managers and their bundled packages do not need to ship to production.

## Run on Kubernetes

```bash
kubectl apply -f k8s/
kubectl port-forward svc/muse-devops 3000:80
curl http://127.0.0.1:3000/ready
```

The Deployment wires `/health` to the liveness probe and `/ready` to the readiness probe, sets resource requests/limits, and runs with a hardened security context: non-root, read-only root filesystem, all capabilities dropped.

The manifests pull the published image from GHCR: `ghcr.io/pmostardinha23/muse-devops:latest`. Each pipeline run on `main` also publishes an immutable `sha-<commit>` tag, which is the tag to pin in production.

## Validation pipelines

Every push and pull request to `main` runs:

- **CI — Lint and test** (`.github/workflows/ci.yml`)
  - Matrix build on Node 20 and 22
  - `npm ci`, `npm audit --audit-level=high`, syntax lint, unit tests with the built-in Node test runner
- **CI — Docker build, smoke test and publish**
  - Builds the image, scans it with Trivy (fails on fixable `HIGH`/`CRITICAL` vulnerabilities), runs the container, and smoke-tests `/health`, `/ready`, `/api/checks` and `/metrics`
  - On push to `main` only, publishes the tested image to GHCR as `latest` and `sha-<commit>`, authenticated with the workflow `GITHUB_TOKEN` (`packages: write`)
- **CI — Validate workflows and manifests**
  - `actionlint` for the GitHub Actions workflows
  - `kubeconform -strict` for the Kubernetes manifests
- **CodeQL** (`.github/workflows/codeql.yml`) — static security analysis for JavaScript, on push, pull request and weekly
- **Dependabot** (`.github/dependabot.yml`) — weekly updates for GitHub Actions, Docker and npm

## Project structure

```text
src/
  app.js        HTTP server, routes and payload validation
  checks.js     Backend checks (process, system, config, disk, dependency)
  server.js     Entry point, config gate and graceful shutdown
test/
  app.test.js   Endpoint and validation tests (node:test)
scripts/
  check-syntax.js
k8s/
  deployment.yaml
  service.yaml
.github/workflows/
  ci.yml
  codeql.yml
Dockerfile
```

## Configuration

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3000` | HTTP port (1–65535) |
| `NODE_ENV` | `development` | `development`, `test` or `production` |
| `DEPENDENCY_URL` | — | Optional URL verified by the readiness and checks endpoints |

## Roadmap

- [x] Backend-checks API with health, readiness and metrics
- [x] CI pipeline: lint, tests, audit, Docker smoke test, manifest validation
- [x] Kubernetes Deployment and Service with probes and hardened security context
- [x] Publish the image to GHCR from the pipeline
- [ ] GitOps delivery with Argo CD / Flux
- [ ] Deploy on AWS as part of the Solutions Architect study path

## About

Pedro Mostardinha — engineer, CKAD certified, working in Reliability / SRE / DevOps. Interested in Linux, networking, Kubernetes and Cloud Native, CI/CD automation, observability and applied AI.
