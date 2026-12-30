CREATE TABLE IF NOT EXISTS game_scores (
    id BIGSERIAL PRIMARY KEY,
    player_name VARCHAR(32) NOT NULL,
    game VARCHAR(32) NOT NULL CHECK (game IN ('coin-catcher', 'crypto-memory')),
    score INTEGER NOT NULL CHECK (score >= 0 AND score <= 1000000),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS game_scores_leaderboard_idx
    ON game_scores (game, score DESC, created_at ASC);

CREATE TABLE IF NOT EXISTS market_prices (
    symbol VARCHAR(20) PRIMARY KEY,
    price NUMERIC(24, 10) NOT NULL,
    observed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
