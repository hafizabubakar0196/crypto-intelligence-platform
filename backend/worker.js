const http = require("node:http");
const { Pool } = require("pg");

const pool = new Pool({
  host: process.env.DB_HOST || "db",
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.POSTGRES_USER || "crypto_app",
  password: process.env.POSTGRES_PASSWORD || "compose_local_only",
  database: process.env.POSTGRES_DB || "crypto_scores",
  max: 3,
  idleTimeoutMillis: 30_000,
});

const symbols = ["BTCUSDT", "ETHUSDT", "SOLUSDT"];
const pollInterval = Number(process.env.MARKET_POLL_INTERVAL_MS || 60_000);
const binanceApi = process.env.BINANCE_API_BASE || "https://api.binance.com/api/v3";
let lastSuccessfulPoll = 0;

const healthServer = http.createServer((request, response) => {
  if (request.url === "/live") {
    response.writeHead(200, { "content-type": "application/json" });
    return response.end(JSON.stringify({ status: "alive" }));
  }
  if (request.url === "/ready") {
    const ready = lastSuccessfulPoll > 0 && Date.now() - lastSuccessfulPoll < pollInterval * 4;
    response.writeHead(ready ? 200 : 503, { "content-type": "application/json" });
    return response.end(JSON.stringify({ status: ready ? "ready" : "waiting-for-market-data" }));
  }
  response.writeHead(404);
  response.end();
});

async function pollSymbol(symbol) {
  const response = await fetch(`${binanceApi}/ticker/price?symbol=${symbol}`, {
    signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok) {
    throw new Error(`Binance returned ${response.status} for ${symbol}`);
  }
  const data = await response.json();
  const price = Number(data.price);
  if (!Number.isFinite(price) || price <= 0) {
    throw new Error(`Binance returned an invalid price for ${symbol}`);
  }
  await pool.query(
    `INSERT INTO market_prices (symbol, price, observed_at)
     VALUES ($1, $2, NOW())
     ON CONFLICT (symbol) DO UPDATE
       SET price = EXCLUDED.price, observed_at = EXCLUDED.observed_at`,
    [symbol, price],
  );
  console.log(`Saved ${symbol} price ${price}`);
  return true;
}

async function pollMarkets() {
  await pool.query(
    `CREATE TABLE IF NOT EXISTS market_prices (
       symbol VARCHAR(20) PRIMARY KEY,
       price NUMERIC(24, 10) NOT NULL,
       observed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
     )`,
  );
  const results = await Promise.all(
    symbols.map(async (symbol) => {
      try {
        await pollSymbol(symbol);
        return true;
      } catch (error) {
        console.error(`Market poll failed for ${symbol}:`, error.message);
        return false;
      }
    }),
  );
  if (results.some(Boolean)) {
    lastSuccessfulPoll = Date.now();
  }
}

async function schedulePoll() {
  try {
    await pollMarkets();
  } catch (error) {
    console.error("Market poll cycle failed:", error.message);
  } finally {
    setTimeout(schedulePoll, pollInterval);
  }
}

const healthPort = Number(process.env.WORKER_HEALTH_PORT || 3001);
healthServer.listen(healthPort, "0.0.0.0", () => {
  console.log(`Market worker health endpoint listening on ${healthPort}`);
  schedulePoll();
});

async function shutdown() {
  healthServer.close(async () => {
    await pool.end();
    process.exit(0);
  });
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
