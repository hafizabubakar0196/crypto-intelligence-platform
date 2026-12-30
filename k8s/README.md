# Assignment 03: Kubernetes deployment

This manifest set demonstrates four application Deployments plus a persistent PostgreSQL StatefulSet.

## Kubernetes resources

| Resource | Purpose |
| --- | --- |
| `heatmap-web` Deployment and Service | Two replicas serve the project landing page and RSI heatmap. |
| `games-web` Deployment and Service | Two replicas serve the mini games. |
| `score-api` Deployment and Service | Two replicas serve scores and leaderboard API requests. |
| `market-worker` Deployment | Polls Binance ticker prices and writes the latest values to PostgreSQL. |
| `postgres` StatefulSet and Services | Runs PostgreSQL with a persistent volume claim. |
| ConfigMaps and Secret | Store non-secret configuration and the database password separately. |
| Ingress | Routes `/api`, `/games`, and the landing page to their Services. |
| HPA | Scales the score API from two to five pods when CPU usage exceeds its target. |

Each application Deployment defines replica counts, rolling updates, CPU/memory requests and limits, and startup, readiness, and liveness probes. The database has persistent storage and PostgreSQL health probes.

## Before applying

1. Merge the Assignment 03 pull request to `main`. The Docker Compose pipeline then publishes updated web and API images to GHCR. The API image now includes `worker.js`.
2. Check that a Kubernetes node is ready:

   ```powershell
   kubectl get nodes
   ```

3. Make the two GHCR packages public so the cluster can pull them anonymously, or configure a Kubernetes image-pull secret if the packages must remain private. Never commit a GitHub token to this repository.
4. Create the namespace and database Secret. PowerShell asks for the password without echoing it:

   ```powershell
   kubectl apply -f k8s/namespace.yaml
   $securePassword = Read-Host "Enter a database password for Kubernetes" -AsSecureString
   $plainPassword = [System.Net.NetworkCredential]::new("", $securePassword).Password
   kubectl create secret generic crypto-db --namespace crypto-platform --from-literal=POSTGRES_PASSWORD=$plainPassword --dry-run=client -o yaml | kubectl apply -f -
   Remove-Variable plainPassword, securePassword
   ```

## Apply and inspect the cluster

Run from the repository root:

```powershell
kubectl apply -k k8s/
kubectl rollout status statefulset/postgres -n crypto-platform --timeout=180s
kubectl rollout status deployment/heatmap-web -n crypto-platform --timeout=180s
kubectl rollout status deployment/games-web -n crypto-platform --timeout=180s
kubectl rollout status deployment/score-api -n crypto-platform --timeout=180s
kubectl rollout status deployment/market-worker -n crypto-platform --timeout=180s
kubectl get deployments,pods,services,statefulsets,persistentvolumeclaims,ingress,hpa -n crypto-platform -o wide
```

If a pod shows `ImagePullBackOff`, check that its GHCR package is public or that the namespace has a valid image-pull Secret. If the worker remains unready, check its logs and network access to the Binance public API:

```powershell
kubectl logs deployment/market-worker -n crypto-platform
```

## Open the project locally

Port-forward the heatmap web Service. Use port `8081` to avoid colliding with the Docker Compose port `8080`:

```powershell
kubectl port-forward service/heatmap-web 8081:80 -n crypto-platform
```

Keep that terminal running, then open `http://localhost:8081`. The Nginx image proxies `/api/` to the in-cluster `api` Service. The Ingress object is included for clusters that have an NGINX Ingress controller; port-forward works without one.

## Show scaling and rolling updates

The API HPA needs a metrics API such as metrics-server. If metrics are available, inspect it with `kubectl get hpa -n crypto-platform`. You can also show a manual scale and a rollout:

```powershell
kubectl scale deployment/games-web --replicas=3 -n crypto-platform
kubectl get pods -n crypto-platform -l app=games-web -o wide
kubectl rollout restart deployment/score-api -n crypto-platform
kubectl rollout status deployment/score-api -n crypto-platform
kubectl rollout history deployment/score-api -n crypto-platform
```

## Check market data in PostgreSQL

After the market worker becomes ready, query the latest stored prices:

```powershell
kubectl exec -n crypto-platform statefulset/postgres -- psql -U crypto_app -d crypto_scores -c "SELECT symbol, price, observed_at FROM market_prices ORDER BY symbol;"
```

The database volume is persistent. Do not delete the namespace until the assignment evidence is saved because deleting it also removes the StatefulSet's volume claim.

## Assignment screenshots and headings

Capture these screens as you follow the steps above. Keep the terminal output visible and readable.

1. **Screenshot 1: Kubernetes Cluster Node Ready** — output from `kubectl get nodes` showing the node as `Ready`.
2. **Screenshot 2: Four Application Deployments** — `kubectl get deployments -n crypto-platform` showing `heatmap-web`, `games-web`, `score-api`, and `market-worker`.
3. **Screenshot 3: Pods, Services, and Persistent Storage** — `kubectl get pods,services,statefulsets,persistentvolumeclaims -n crypto-platform -o wide`.
4. **Screenshot 4: Kubernetes Health and Scaling Resources** — `kubectl get ingress,hpa -n crypto-platform` plus rollout status showing all four Deployments available.
5. **Screenshot 5: Project Running Through Kubernetes** — browser open at `http://localhost:8081` while `kubectl port-forward` is running.
6. **Screenshot 6: Market Worker Data Stored in PostgreSQL** — `psql` query results from the market-prices command above.
7. **Screenshot 7: Replica Scaling and Rolling Update** — pod list after the manual scale and successful `rollout status`/`rollout history` commands.
8. **Screenshot 8: Assignment 03 Pull Request and GitHub Actions** — PR merged and green Docker pipeline run on GitHub.
