const http = require("node:http");
const { Pool } = require("pg");

const pool = new Pool({
  host: process.env.DB_HOST || "db",
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.POSTGRES_USER || "crypto_app",
  password: process.env.POSTGRES_PASSWORD || "compose_local_only",
  database: process.env.POSTGRES_DB || "crypto_scores",
  max: 10,
  idleTimeoutMillis: 30_000,
});

const allowedGames = new Set(["coin-catcher", "crypto-memory"]);

function sendJson(response, status, body) {
  response.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
  });
  response.end(JSON.stringify(body));
}

async function readJson(request) {
  let raw = "";
  for await (const chunk of request) {
    raw += chunk;
    if (raw.length > 8_192) {
      throw Object.assign(new Error("Request body is too large."), { status: 413 });
    }
  }
  try {
    return JSON.parse(raw || "{}");
  } catch {
    throw Object.assign(new Error("Request body must be valid JSON."), { status: 400 });
  }
}

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, "http://localhost");
  try {
    if (request.method === "GET" && url.pathname === "/api/health") {
      await pool.query("SELECT 1");
      return sendJson(response, 200, { status: "ok", service: "score-api", database: "connected" });
    }

    if (request.method === "GET" && url.pathname === "/api/leaderboard") {
      const game = url.searchParams.get("game") || "coin-catcher";
      if (!allowedGames.has(game)) {
        return sendJson(response, 400, { error: "Unknown game." });
      }
      const result = await pool.query(
        `SELECT player_name AS "playerName", game, score,
                created_at AS "createdAt"
           FROM game_scores
          WHERE game = $1
          ORDER BY score DESC, created_at ASC
          LIMIT 10`,
        [game],
      );
      return sendJson(response, 200, { game, scores: result.rows });
    }

    if (request.method === "GET" && url.pathname === "/api/markets") {
      const result = await pool.query(
        `SELECT symbol, price::text AS price, observed_at AS "observedAt"
           FROM market_prices
          ORDER BY symbol`,
      );
      return sendJson(response, 200, { prices: result.rows });
    }

    if (request.method === "POST" && url.pathname === "/api/scores") {
      const body = await readJson(request);
      const playerName = typeof body.playerName === "string" ? body.playerName.trim() : "";
      const game = body.game;
      const score = Number(body.score);
      if (!playerName || playerName.length > 32) {
        return sendJson(response, 400, { error: "Player name must be 1 to 32 characters." });
      }
      if (!allowedGames.has(game)) {
        return sendJson(response, 400, { error: "Unknown game." });
      }
      if (!Number.isInteger(score) || score < 0 || score > 1_000_000) {
        return sendJson(response, 400, { error: "Score must be an integer from 0 to 1000000." });
      }
      const result = await pool.query(
        `INSERT INTO game_scores (player_name, game, score)
         VALUES ($1, $2, $3)
         RETURNING player_name AS "playerName", game, score,
                   created_at AS "createdAt"`,
        [playerName, game, score],
      );
      return sendJson(response, 201, { score: result.rows[0] });
    }

    return sendJson(response, 404, { error: "Not found." });
  } catch (error) {
    console.error("API request failed:", error.message);
    return sendJson(response, error.status || 500, {
      error: error.status ? error.message : "The request could not be completed.",
    });
  }
});

const port = Number(process.env.PORT || 3000);
server.listen(port, "0.0.0.0", () => {
  console.log(`Score API listening on ${port}`);
});

async function shutdown() {
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
