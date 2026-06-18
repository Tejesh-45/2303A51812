Screenshot Instructions for submission

Follow these steps and capture a screenshot for each numbered item. Save images with the suggested filenames and include them in your final submission under `vehicle-scheduler-be/screenshots/`.

1) Start `notification-app-be` terminal
- Command:
  cd notification-app-be
  npm install
  npm start
- Screenshot filename: notification-app-start.png
- What to capture: terminal showing "Notification app listening on 3001" and the working directory.

2) Start `vehicle-scheduler-be` terminal
- Command:
  cd vehicle-scheduler-be
  npm install
  node server.js
- Screenshot filename: vehicle-scheduler-start.png
- What to capture: terminal showing "Vehicle scheduler listening on 3002" and the working directory.

3) Notification service health
- Command:
  curl -i "http://localhost:3001/health"
- Screenshot filename: notification-health.png
- What to capture: the curl output showing HTTP/1.1 200 and JSON {"status":"ok","service":"notification-app-be"}

4) Vehicle scheduler health
- Command:
  curl -i "http://localhost:3002/health"
- Screenshot filename: scheduler-health.png
- What to capture: curl output showing 200 and JSON {"status":"ok","service":"vehicle-scheduler-be"}

5) Mock optimize run (no token)
- Command:
  curl -i "http://localhost:3002/api/v1/optimize?depotId=1&mock=true"
- Screenshot filename: optimize-mock.png
- What to capture: the curl output JSON with selected items, totalValue, totalWeight.

6) Real optimize run (forwarded Authorization)
- Command:
  curl -i -H "Authorization: Bearer YOUR_VALID_TOKEN" "http://localhost:3002/api/v1/optimize?depotId=1"
- Screenshot filename: optimize-real.png
- What to capture: the response (200 or error). Redact token in screenshot if visible.

7) Show vehicle scheduler request logs
- Command:
  Get-Content "vehicle-scheduler-be/requests.log" -Tail 30
- Screenshot filename: scheduler-requests-log.png
- What to capture: last 20-30 lines showing recent requests including optimize/mock and health entries.

8) Show notification app request logs
- Command:
  Get-Content "notification-app-be/requests.log" -Tail 30
- Screenshot filename: notification-requests-log.png
- What to capture: last 20-30 lines showing notification API calls and health queries.

9) Forwarding log (presence of Authorization)
- Command:
  Get-Content "vehicle-scheduler-be/forwarding.log" -Tail 30
- Screenshot filename: forwarding-log.png
- What to capture: entries indicating whether Authorization header was forwarded (non-sensitive boolean).

Notes and tips:
- For Windows PowerShell, use backslash paths exactly as above.
- Do NOT include raw bearer tokens in screenshots. If a token appears in terminal output, blur or redact it.
- If any command returns an error (port in use, 502 from external), capture the error output as evidence.
- Create a folder `vehicle-scheduler-be/screenshots/` and store screenshots there before zipping or uploading.

Optional: I can run the commands and paste the outputs here so you can screenshot text outputs directly. Reply "run" if you want me to re-run commands and paste outputs.

Uploaded screenshots (detected in `vehicle-scheduler-be/screenshots/`):

- `Screenshot 2026-06-18 132857.png` — captured output (please rename to one of the suggested filenames above, e.g. `scheduler-health.png`)
- `Screenshot 2026-06-18 133135.png` — captured output (please rename to one of the suggested filenames above, e.g. `optimize-mock.png`)

If you want, I can automatically copy these into the canonical filenames listed earlier (`scheduler-health.png`, `optimize-mock.png`, etc.). Reply with which mapping to apply or say `auto` to map by best guess.

Auto-mapping applied (recommended). Please run these commands in PowerShell from the workspace root to rename the detected screenshots:

```
Rename-Item -Path "vehicle-scheduler-be/screenshots/Screenshot 2026-06-18 132857.png" -NewName "scheduler-health.png"
Rename-Item -Path "vehicle-scheduler-be/screenshots/Screenshot 2026-06-18 133135.png" -NewName "optimize-mock.png"
```

After running the commands, the files will be available as `vehicle-scheduler-be/screenshots/scheduler-health.png` and `vehicle-scheduler-be/screenshots/optimize-mock.png`.
