# Stage 1

## Core actions
- Fetch notifications for a user (paginated)
- Fetch a single notification
- Mark notification(s) as read
- Create (send) notification
- Broadcast / Notify all
- Subscribe/unsubscribe for real-time push

## REST API Endpoints

1. GET /api/v1/notifications
   - Headers: Authorization: Bearer <token>
   - Query: userId, page, limit, unreadOnly (bool)
   - Response: { notifications: [ { id, type, message, data, isRead, createdAt } ], page, total }

2. GET /api/v1/notifications/{id}
   - Headers: Authorization
   - Response: { id, type, message, data, isRead, createdAt }

3. POST /api/v1/notifications
   - Headers: Authorization
   - Body: { target: { userIds[] | group | all }, type, message, data }
   - Response: { jobId }

4. POST /api/v1/notifications/mark-read
   - Headers: Authorization
   - Body: { userId, ids[] }
   - Response: { updatedCount }

5. POST /api/v1/notifications/subscribe
   - Headers: Authorization
   - Body: { userId, transport: "websocket" | "webhook" | "fcm", endpoint }
   - Response: { subscriptionId }

6. POST /api/v1/notifications/unsubscribe
   - Headers: Authorization
   - Body: { subscriptionId }
   - Response: { ok: true }

### Real-time mechanism
- Primary: WebSocket channel per connected user (or socket.io) for low-latency in-app push.
- Fallbacks: Server-Sent Events (SSE) or polling for older browsers.
- For mobile: integrate with FCM/APNs for silent push delivery.
- Delivery flow: Producer -> Message queue (Kafka/Rabbit/Redis Streams) -> Notifier workers -> push via WebSocket/FCM + persist to DB.

# Stage 2

## Recommended storage
- Primary store: PostgreSQL for notification metadata (ACID, rich queries, indexes).
- Secondary store / cache: Redis for recent/unread lists and rate limiting.
- For very large volumes: consider write-optimized store (Cassandra) or a hybrid where DB holds authoritative state and an append-only event log (Kafka) stores events.

## Reasoning
- Relational DB simplifies queries (filters, joins) and ensures consistency for read/mark-read flows.
- Redis provides fast per-user unread counters and recent-notifications cache for page loads.

## Schema (Postgres)
notifications
- id UUID PRIMARY KEY
- user_id BIGINT NOT NULL
- type VARCHAR(64)
- message TEXT
- data JSONB
- is_read BOOLEAN DEFAULT FALSE
- created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
Indexes:
- (user_id, is_read, created_at DESC)
- (user_id, created_at DESC)

subscriptions
- id UUID PRIMARY KEY
- user_id BIGINT
- transport VARCHAR
- endpoint TEXT
- created_at TIMESTAMP

## Volume problems & mitigations
- Problem: table growth slows scans and increases index size.
  - Mitigation: partition notifications by range on created_at or by user_id hash.
- Problem: frequent reads for unread on each page load.
  - Mitigation: maintain per-user unread counter in Redis and recent-notifications cache.
- Problem: large fan-out when sending to many users.
  - Mitigation: use background jobs and batching; use streaming (Kafka) for fan-out.

## Example queries
1. Get unread notifications (optimized):
   - Use index on (user_id, is_read, created_at)
   SQL:
   SELECT id, type, message, data, created_at FROM notifications
   WHERE user_id = $1 AND is_read = false
   ORDER BY created_at DESC
   LIMIT $2 OFFSET $3;

2. Mark multiple as read:
   UPDATE notifications SET is_read = true WHERE user_id = $1 AND id = ANY($2::uuid[]);

# Stage 3

Current slow query:
```
SELECT * FROM notifications
WHERE studentID = 1042 AND isRead = false
ORDER BY createdAt DESC;
```

Why it's slow:
- Full-table scans or large index scans if index not used or if data highly skewed.
Recommendations:
- Ensure composite index: (studentID, isRead, createdAt DESC).
- Avoid SELECT * — fetch only needed columns.
- Use LIMIT pagination.
- Use partitioning by studentID range or createdAt to reduce index size.

# Stage 4

Performance improvements and tradeoffs:

- Caching with Redis:
  - Store latest N notifications and unread counts per user in Redis.
  - Tradeoff: eventual consistency; need cache invalidation when marking read.

- Materialized view / denormalized table:
  - Maintain a per-user inbox table with latest unread pointers.
  - Tradeoff: complexity of maintaining consistency on writes.

- Rate-limit and debounce client requests:
  - Avoid fetching on every page load; fetch on visibility or poll every X seconds.
  - Tradeoff: slightly less real-time UX.

- Push instead of pull:
  - Use WebSocket to push new notifications; page doesn't need to fetch repeatedly.
  - Tradeoff: requires connection management and scaling WebSocket servers.

- Read replicas and sharding:
  - Offload reads to replicas; shard by user_id for write scale.
  - Tradeoff: complexity and eventual consistency across replicas.

# Stage 5

Shortcomings of naive notify_all pseudocode:
- Synchronous loop causes slow completion and risk of partial failure.
- No retry, no idempotency, and no durable job tracking.

Design for reliability & speed:
- Use an asynchronous job queue for fan-out (e.g., Kafka, RabbitMQ, or a task queue like Celery/Sidekiq).
- Break into stages: create notification records in DB (batch insert or job), publish events to queue, workers handle email/send/push with retries and dead-letter queue (DLQ).
- Keep DB writes and external sends decoupled: write-first (persist event), then process send in workers. This ensures auditability and retryability.

Revised pseudocode:

function notify_all(student_ids, message):
    jobId = create_job_record(type="notify_all", payload={student_ids, message})
    for batch in chunk(student_ids, 1000):
        enqueue("notify_batch", { jobId, batch, message })
    return { jobId }

Worker (notify_batch):
    for student_id in batch:
        -- idempotent DB insert / upsert to notifications table
        upsert_notification(student_id, message)
        publish_event("push", student_id, message)
        enqueue("send_email", { student_id, message })

Worker (send_email):
    attempts = 0
    while attempts < MAX_RETRIES:
        success = email_api.send(student_id, message)
        if success: break
        attempts += 1
    if not success: send to DLQ and log; optionally retry from admin console

Notes:
- Decoupling prevents external API failures from blocking DB writes.
- Using idempotent operations prevents duplicates on retries.
- Use bulk operations and batch sizes tuned to throughput.
