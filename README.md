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

The current MVPs are browser based. Backend APIs, persistent storage, Docker Compose, and Kubernetes can be introduced in later assignment stages as the project grows.

## Assignment 01 evidence

The repository uses a main branch, feature branches, commits, pull requests, and a GitHub Actions workflow. The workflow checks all HTML files in rontend/ on pushes and pull requests targeting main.
