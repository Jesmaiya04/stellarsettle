# Soroban event indexing options

The backend currently polls Soroban RPC and persists a cursor. This is simple,
read-only, and keeps deployment self-contained, but long outages can require a
larger backfill and RPC provider retention becomes an operational dependency.

## Options

| Option | Strength | Trade-off |
| --- | --- | --- |
| Current RPC poller | No third-party account; deterministic cursor | Backfill and provider rate limits are our responsibility |
| SubQuery | Indexed query API and historical replay | Indexer deployment/configuration and hosted-service dependency |
| Mercury | Stellar-focused ingestion and normalized event access | External availability, pricing, and schema coupling |

Recommendation: keep the RPC cursor as the source of truth for settlement
events, add an adapter interface for an indexer, and use SubQuery or Mercury as
a rebuild/analytics source only after replay parity is measured. The adapter
should preserve event IDs and ledger cursors so switching providers cannot
duplicate payouts or notifications.

## Webhook delivery

Milestone notifications should be emitted from the persisted event transaction,
not directly from the RPC callback. Store an endpoint, secret hash, event ID,
attempt count, and next retry time; sign the canonical JSON body with HMAC-SHA256
in `X-StellarSettle-Signature`; retry with bounded exponential backoff and stop
after a dead-letter threshold.
