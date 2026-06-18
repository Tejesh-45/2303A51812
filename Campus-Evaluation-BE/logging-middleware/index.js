const fs = require('fs');
const path = require('path');

function createLogger(options = {}) {
  const logFile = options.file || path.join(__dirname, 'requests.log');

  return function loggingMiddleware(req, res, next) {
    const start = Date.now();
    res.on('finish', () => {
      const entry = {
        method: req.method,
        url: req.originalUrl || req.url,
        status: res.statusCode,
        durationMs: Date.now() - start,
        timestamp: new Date().toISOString(),
      };
      const line = JSON.stringify(entry) + '\n';
      fs.appendFile(logFile, line, (err) => {
        if (err) console.error('Logger write failed:', err);
      });
    });
    next(); 
  };
}

module.exports = {createLogger};
