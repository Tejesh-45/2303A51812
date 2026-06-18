## Logging Middleware

Run:

```bash
node -e "require('./index')"
```

Usage:

Require the module from other services and use `createLogger()` as Express middleware. Example in other services: `app.use(require('../logging-middleware').createLogger())`.

This middleware appends JSON lines to `requests.log` in the middleware folder by default.
