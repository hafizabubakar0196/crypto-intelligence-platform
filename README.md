# Crypto Intelligence & Games Platform

A semester project combining a live crypto RSI heatmap with lightweight crypto themed games.

## MVP features

- **RSI Heatmap:** Binance market data, RSI based coin filters, search, and market charts.
- **Mini Games:** Coin Catcher and Crypto Memory.
- **Single page entry point:** open `frontend/index.html` and choose a section.

## Run locally

Open `frontend/index.html` in a modern browser. The heatmap needs an internet connection to load its CDN libraries and Binance market data. The games run in the browser.

## Project structure

```text
frontend/
  index.html             Project entry page
  heatmap/index.html     RSI heatmap MVP
  games/index.html       Crypto mini games MVP
.github/workflows/ci.yml Basic HTML validation on pushes and pull requests
```

## Git workflow (Assignment 01)

1. Keep `main` as the stable branch.
2. Create a focused branch, for example `feature/games-section`.
3. Commit related changes with a clear message and push the branch.
4. Open a pull request, review it, then merge into `main`.
5. GitHub Actions runs the HTML validation workflow on pushes and pull requests.

Example commands:

```bash
git switch -c feature/readme
git add README.md
git commit -m "docs: add project overview and workflow"
git push -u origin feature/readme
```

## Next semester project steps

The original MVPs were browser based. Assignment 02 adds a score API and PostgreSQL persistence; Kubernetes can be introduced in the next assignment stage.

## Assignment 02: Docker Compose

The Compose stack runs four services:

- **web:** Nginx serves the heatmap and mini games on `http://localhost:8080` and proxies `/api/` requests.
- **api:** Node.js validates game scores and serves the leaderboard.
- **market-worker:** Node.js polls Binance ticker prices and stores the latest values in PostgreSQL.
- **db:** PostgreSQL stores scores in the named `postgres_data` volume.

Start the stack from the project root:

```bash
docker compose up --build
```

Open `http://localhost:8080`. To stop the services, run `docker compose down`. To remove the saved database volume too, run `docker compose down -v`.

The local Compose defaults are for coursework only. Set `POSTGRES_USER`, `POSTGRES_PASSWORD`, and `POSTGRES_DB` in a local `.env` file for a private local configuration; `.env` is ignored by Git.

### Score API

- `GET /api/health` checks that the API can query PostgreSQL.
- `GET /api/leaderboard?game=coin-catcher` returns the top 10 scores. `crypto-memory` is also supported.
- `POST /api/scores` accepts JSON with `playerName`, `game`, and integer `score` fields.

### GitHub Actions pipeline

`.github/workflows/docker-pipeline.yml` validates the Compose file and builds the web and API images on pull requests and pushes. Pushes to `main` and version tags also publish both images to GitHub Container Registry (GHCR) with the repository's `GITHUB_TOKEN`.

## Assignment 03: Kubernetes

The Kubernetes manifests define separate web, games, API, and market-worker Deployments, plus PostgreSQL as a StatefulSet with persistent storage. They also include Services, ConfigMaps, a Secret setup command, probes, resource requests and limits, an Ingress, and an API HPA. See [k8s/README.md](k8s/README.md) for cluster setup, apply, rollout, and evidence commands.

## Assignment 01 evidence

The repository uses a main branch, feature branches, commits, pull requests, and a GitHub Actions workflow. The workflow checks all HTML files in rontend/ on pushes and pull requests targeting main.
