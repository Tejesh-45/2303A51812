const express = require('express');
const { createLogger } = require('../logging-middleware');

const app = express();
app.use(express.json());
app.use(createLogger({ file: __dirname + '/requests.log' }));

const http = require('http');

app.get('/api/v1/schedule', (req, res) => {
  res.json({ schedule: [] });
});

// Health check
app.get('/health', (req, res) => res.json({ status: 'ok', service: 'vehicle-scheduler-be' }));

app.get('/', (req, res) => res.send('vehicle-scheduler-be running'));

// Optimize endpoint: fetch depot mechanic hours and vehicles, solve 0/1 knapsack
app.get('/api/v1/optimize', async (req, res) => {
  try {
    const depotId = parseInt(req.query.depotId || '1', 10);
    const useMock = req.query.mock === 'true' || req.query.mock === '1';
    // fetch depots and vehicles from provided evaluation API
    const authHeader = {};
    if (req.headers && req.headers.authorization) authHeader.Authorization = req.headers.authorization;
    let depots, vehicles;
    if (useMock) {
      depots = { depots: [ { ID: 1, MechanicHours: 60 }, { ID:2, MechanicHours:135 } ] };
      vehicles = { vehicles: [ { TaskID: 't1', DurationHours: 10, Score: 60 }, { TaskID: 't2', DurationHours: 20, Score: 100 }, { TaskID: 't3', DurationHours: 30, Score: 120 } ] };
    } else {
      logForwarding('http://4.224.186.213/evaluation-service/depots', authHeader);
      depots = await fetchJson('http://4.224.186.213/evaluation-service/depots', authHeader);
      logForwarding('http://4.224.186.213/evaluation-service/vehicles', authHeader);
      vehicles = await fetchJson('http://4.224.186.213/evaluation-service/vehicles', authHeader);
    }

    const depot = (depots && depots.depots || []).find(d => d.ID === depotId) || (depots.depots && depots.depots[0]);
    if (!depot) return res.status(502).json({ error: 'Depot info not available' });

    const capacity = depot.MechanicHours || 0;
    const items = (vehicles && vehicles.vehicles) || [];

    // Each vehicle expected to have TaskID, DurationHours and Score (assume keys)
    const list = items.map(v => ({ id: v.TaskID || v.ID || JSON.stringify(v), weight: v.DurationHours || v.Duration || 1, value: v.Score || v.Importance || v.Value || 1 }));

    const result = knapsack(list, capacity);
    res.json({ depotId: depot.ID, capacity, totalValue: result.totalValue, totalWeight: result.totalWeight, items: result.items });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: String(err) });
  }
});

function fetchJson(url, headers = {}) {
  return new Promise((resolve, reject) => {
    const options = new URL(url);
    options.headers = headers;
    http.get(options, (r) => {
      let data = '';
      r.on('data', chunk => data += chunk);
      r.on('end', () => {
        try { resolve(JSON.parse(data)); } catch (e) { reject(e); }
      });
    }).on('error', reject);
  });
}

function logForwarding(url, headers) {
  try {
    const fs = require('fs');
    const entry = { timestamp: new Date().toISOString(), url, forwardedAuthorization: !!(headers && headers.Authorization) };
    // write a non-sensitive record to forwarding.log and to the requests log
    try { fs.appendFileSync(__dirname + '/forwarding.log', JSON.stringify(entry) + '\n'); } catch (e) {}
    try { fs.appendFileSync(__dirname + '/requests.log', JSON.stringify({ forwardedLog: entry, timestamp: new Date().toISOString() }) + '\n'); } catch (e) {}
  } catch (e) {
    // swallow logging errors
  }
}

// 0/1 knapsack dynamic programming optimized for capacity (integer hours)
function knapsack(items, capacity) {
  const n = items.length;
  const W = Math.floor(capacity);
  const dp = new Array(W+1).fill(0);
  const pick = Array.from({ length: n }, () => new Array(W+1).fill(false));

  for (let i = 0; i < n; i++) {
    const wt = Math.floor(items[i].weight);
    const val = items[i].value;
    for (let w = W; w >= wt; w--) {
      const cand = dp[w-wt] + val;
      if (cand > dp[w]) {
        dp[w] = cand;
        pick[i][w] = true;
      }
    }
  }

  // reconstruct
  let w = W; const chosen = [];
  for (let i = n-1; i >= 0; i--) {
    if (pick[i][w]) {
      chosen.push(items[i]);
      w -= Math.floor(items[i].weight);
    }
  }
  const totalWeight = chosen.reduce((s,it)=>s+it.weight,0);
  const totalValue = chosen.reduce((s,it)=>s+it.value,0);
  return { items: chosen.reverse(), totalWeight, totalValue };
}

const port = process.env.PORT || 3002;
app.listen(port, () => console.log(`Vehicle scheduler listening on ${port}`));
