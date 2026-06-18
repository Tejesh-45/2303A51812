const express = require('express');
const { createLogger } = require('../logging-middleware');

const app = express();
app.use(express.json());
app.use(createLogger({ file: __dirname + '/requests.log' }));

app.get('/api/v1/notifications', (req, res) => {
  // stubbed response
  res.json({ notifications: [], page: 1, total: 0 });
});

// Health check
app.get('/health', (req, res) => res.json({ status: 'ok', service: 'notification-app-be' }));

app.get('/', (req, res) => res.send('notification-app-be running'));

const port = process.env.PORT || 3001;
app.listen(port, () => console.log(`Notification app listening on ${port}`));
