CREATE TABLE users (
    id UUID PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(120) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL,
    coin_balance BIGINT NOT NULL DEFAULT 0,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    version BIGINT NOT NULL DEFAULT 0
);

CREATE INDEX idx_users_email ON users (email);
CREATE INDEX idx_users_username ON users (username);

CREATE TABLE game_config (
    id BIGINT PRIMARY KEY,
    min_stake BIGINT NOT NULL,
    max_stake BIGINT NOT NULL,
    stake_step BIGINT NOT NULL,
    low_multiplier INT NOT NULL,
    seven_multiplier INT NOT NULL,
    high_multiplier INT NOT NULL,
    game_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at TIMESTAMPTZ NOT NULL,
    updated_by VARCHAR(100) NOT NULL
);

INSERT INTO game_config (
    id, min_stake, max_stake, stake_step,
    low_multiplier, seven_multiplier, high_multiplier,
    game_enabled, updated_at, updated_by
) VALUES (
    1, 50, 10000, 50,
    2, 3, 2,
    TRUE, CURRENT_TIMESTAMP, 'SYSTEM'
);

CREATE TABLE game_rounds (
    id UUID PRIMARY KEY,
    player_id UUID NOT NULL REFERENCES users(id),
    selected_option VARCHAR(10) NOT NULL,
    stake BIGINT NOT NULL,
    dice_one INT NOT NULL,
    dice_two INT NOT NULL,
    total INT NOT NULL,
    multiplier INT NOT NULL,
    payout BIGINT NOT NULL,
    result VARCHAR(10) NOT NULL,
    balance_before BIGINT NOT NULL,
    balance_after BIGINT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    idempotency_key VARCHAR(128) NOT NULL,
    CONSTRAINT uk_game_rounds_player_idempotency UNIQUE (player_id, idempotency_key)
);

CREATE INDEX idx_game_rounds_player_date ON game_rounds (player_id, created_at DESC);
CREATE INDEX idx_game_rounds_created_at ON game_rounds (created_at DESC);

CREATE TABLE wallet_transactions (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id),
    game_round_id UUID REFERENCES game_rounds(id),
    type VARCHAR(30) NOT NULL,
    amount BIGINT NOT NULL,
    balance_before BIGINT NOT NULL,
    balance_after BIGINT NOT NULL,
    description VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX idx_wallet_tx_user_date ON wallet_transactions (user_id, created_at DESC);
CREATE INDEX idx_wallet_tx_created_at ON wallet_transactions (created_at DESC);

CREATE TABLE admin_audit_logs (
    id UUID PRIMARY KEY,
    admin_id UUID NOT NULL REFERENCES users(id),
    action VARCHAR(80) NOT NULL,
    entity_type VARCHAR(50) NOT NULL,
    entity_id VARCHAR(100) NOT NULL,
    old_value TEXT,
    new_value TEXT,
    ip_address VARCHAR(64),
    created_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX idx_admin_audit_created_at ON admin_audit_logs (created_at DESC);

CREATE TABLE refresh_tokens (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id),
    token_hash VARCHAR(128) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX idx_refresh_tokens_user_id ON refresh_tokens (user_id);
