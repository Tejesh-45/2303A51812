## Vehicle Scheduler Backend

Run locally:

```bash
cd vehicle-scheduler-be
npm install
npm start
```

Example request:

```bash
curl "http://localhost:3002/api/v1/schedule"
```

This service uses the shared logging middleware at `../logging-middleware`.

Health check:

```bash
curl -i "http://localhost:3002/health"
```
