# Deployment Notes

QuickLink-API was deployed on 25 December 2026 on a remote Linux VM from [iximiuz Labs](https://labs.iximiuz.com/) (Docker Playground, free plan). The VM is temporary: it is deleted when the session ends, and the public URL stops with it.

## Challenges and Solutions

### 1. Finding a server without paying

InterServer, the first provider I looked at, had no free trial that I could find. I used an iximiuz Labs VM instead. It gives a real remote Linux terminal, but only for a limited time, so I tested the project and took the screenshots while the VM was running.

### 2. Short links need the public address

The app builds every short link from `BASE_URL`. The default is `http://localhost:3000`, which only works on the server itself. I first left a placeholder in `.env`, then exposed port 3000, copied the public URL and set it as `BASE_URL` before starting the containers.

### 3. The public URL did not respond

The URL timed out at first because the image was built but the containers were not running yet. I started them and checked each layer:

```bash
docker compose up -d --wait
docker compose ps
curl http://localhost:3000/health
curl http://docker-01:3000/health
```

Both containers became `healthy`, both requests returned `{"status":"ok","database":"connected"}`, and the public URL then worked.

### 4. The Copy button needs HTTPS

Browsers allow clipboard access only on HTTPS pages and on localhost. The provider's public URL uses HTTPS, so the button works there. On a VPS opened through `http://<ip>:3000`, the app asks the user to copy the link manually. A domain with an HTTPS certificate would solve this.

## What I Learned

- A successful build does not mean the app is running; `docker compose ps` and `/health` show the real state.
- Settings that depend on the environment belong in `.env`, so the same code runs locally and on a server.
- A permanent deployment needs a VPS that stays on. The steps in the README are the same there.
