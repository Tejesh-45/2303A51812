## Notification App Backend

Run locally:

```bash
cd notification-app-be
npm install
npm start
```

Example requests:

Fetch notifications:

```bash
curl "http://localhost:3001/api/v1/notifications?userId=1&page=1&limit=20"
```

Mark read:

```bash
curl -X POST http://localhost:3001/api/v1/notifications/mark-read \
	-H "Content-Type: application/json" \
	-d '{"userId":1, "ids":["uuid1","uuid2"]}'
```

This service uses the shared logging middleware at `../logging-middleware`.

Health check:

```bash
curl -i "http://localhost:3001/health"
```
