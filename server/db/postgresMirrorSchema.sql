CREATE TABLE IF NOT EXISTS postgres_mirror_documents (
  collection_name text NOT NULL,
  mongo_id text NOT NULL,
  document jsonb NOT NULL,
  mongo_updated_at timestamptz,
  mirrored_at timestamptz NOT NULL DEFAULT now(),
  source_hash text NOT NULL,
  deleted_at timestamptz,
  PRIMARY KEY (collection_name, mongo_id)
);

CREATE INDEX IF NOT EXISTS idx_postgres_mirror_documents_collection
  ON postgres_mirror_documents (collection_name, deleted_at);

CREATE INDEX IF NOT EXISTS idx_postgres_mirror_documents_mongo_updated_at
  ON postgres_mirror_documents (mongo_updated_at DESC NULLS LAST);

CREATE INDEX IF NOT EXISTS idx_postgres_mirror_documents_document_gin
  ON postgres_mirror_documents USING gin (document);

CREATE TABLE IF NOT EXISTS postgres_mirror_state (
  checkpoint_key text PRIMARY KEY,
  checkpoint_value jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE VIEW postgres_mirror_users AS
SELECT
  mongo_id,
  document ->> 'email' AS email,
  document ->> 'logtoId' AS logto_id,
  document -> 'wallets' AS wallets,
  document ->> 'createdAt' AS created_at,
  document ->> 'updatedAt' AS updated_at,
  mirrored_at,
  deleted_at
FROM postgres_mirror_documents
WHERE collection_name = 'users';

CREATE OR REPLACE VIEW postgres_mirror_deployed_contracts AS
SELECT
  mongo_id,
  document ->> 'userAddress' AS user_address,
  document ->> 'contractAddress' AS contract_address,
  document ->> 'network' AS network,
  document ->> 'status' AS status,
  document -> 'contractInfo' AS contract_info,
  document ->> 'createdAt' AS created_at,
  mirrored_at,
  deleted_at
FROM postgres_mirror_documents
WHERE collection_name = 'deployedcontracts';

CREATE OR REPLACE VIEW postgres_mirror_subscriptions AS
SELECT
  mongo_id,
  document #>> '{user}' AS user_id,
  document ->> 'stripeCustomerId' AS stripe_customer_id,
  document ->> 'stripeSubscriptionId' AS stripe_subscription_id,
  document ->> 'plan' AS plan,
  document ->> 'status' AS status,
  mirrored_at,
  deleted_at
FROM postgres_mirror_documents
WHERE collection_name = 'subscriptions';
