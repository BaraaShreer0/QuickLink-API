# QuickLink-API

[![CI](https://github.com/BaraaShreer0/QuickLink-API/actions/workflows/ci.yml/badge.svg)](https://github.com/BaraaShreer0/QuickLink-API/actions/workflows/ci.yml)

A Dockerized URL shortener with click statistics, built with Node.js, Express and PostgreSQL.

Paste a long link, get a short one, and see how many times it was opened.

![QuickLink web page with two short links](docs/screenshots/copy-button-after.jpg)

## Tech Stack

- Node.js 22 (LTS) and Express 5
- PostgreSQL 17
- HTML, CSS and JavaScript (no framework)
- Docker (multi-stage build) and Docker Compose
- GitHub Actions

## Quick Start with Docker

You need [Git](https://git-scm.com/) and [Docker](https://docs.docker.com/get-started/get-docker/) with Docker Compose. Node.js and PostgreSQL do not have to be installed.

1. Get the code:

   ```bash
   git clone https://github.com/BaraaShreer0/QuickLink-API.git
   cd QuickLink-API
   ```

2. Create the settings file, then open `.env` and change `DB_PASSWORD`:

   ```bash
   cp .env.example .env
   ```

3. Build the image and start the app with its database:

   ```bash
   docker compose build
   docker compose up -d --wait
   ```

4. Open <http://localhost:3000>.

`docker compose ps` should now list `app` and `db` as `healthy`. The database table is created automatically on the first start.

### Make shortcuts

If `make` is installed, these commands do the same work:

| Command | Docker command | Purpose |
|---|---|---|
| `make build` | `docker compose build` | Build the image |
| `make run` | `docker compose up -d --wait` | Start and wait until healthy |
| `make stop` | `docker compose down` | Stop, keep the data |
| `make logs` | `docker compose logs -f` | Follow the logs |
| `make clean` | `docker compose down -v` | Stop and delete the data |

## Stop and Clean Up

Stop the containers. The links stay saved in the `db-data` volume:

```bash
docker compose down
```

Stop the containers **and delete all saved links**:

```bash
docker compose down -v
```

Remove the application image as well:

```bash
docker image rm quicklink-api
```

## Ports and Environment Variables

| Service | Port in the container | Port on your computer |
|---|---|---|
| `app` | 3000 | 3000 (change it with `PORT`) |
| `db` | 5432 | Not published; only `app` can reach it |

The settings are read from `.env`:

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3000` | Port of the app on your computer |
| `BASE_URL` | `http://localhost:3000` | Address used in the short links; change it together with `PORT` |
| `DB_NAME` | `quicklink` | Database name |
| `DB_USER` | `quicklink` | Database user |
| `DB_PASSWORD` | none, required | Database password |
| `DB_HOST` | `localhost` | Only used without Docker; Compose sets it to `db` |
| `DB_PORT` | `5432` | Only used without Docker |

PostgreSQL stores the name, user and password on its first start. To change them later, run `docker compose down -v` first, which deletes the saved links.

## API

| Method | Path | Description | Responses |
|---|---|---|---|
| GET | `/` | Web page | 200 |
| POST | `/api/links` | Create a short link | 201, 400 |
| GET | `/api/links` | List the links and their visits | 200 |
| GET | `/health` | App and database status | 200, 503 |
| GET | `/:code` | Count the visit and redirect | 302, 404 |

## Try It

**Browser:** open <http://localhost:3000>, shorten a link, open it, and see its visits increase.

**curl** (Linux, macOS or Git Bash):

```bash
# Health check
curl http://localhost:3000/health

# Create a short link
curl -X POST http://localhost:3000/api/links \
  -H "Content-Type: application/json" \
  -d '{"url":"https://example.com"}'

# List the links
curl http://localhost:3000/api/links

# Open a short link (replace CODE with a code from the list)
curl -i http://localhost:3000/CODE

# An invalid URL returns 400
curl -i -X POST http://localhost:3000/api/links \
  -H "Content-Type: application/json" \
  -d '{"url":"ftp://example.com"}'
```

**Windows PowerShell** handles quotes differently, so create a link with:

```powershell
Invoke-RestMethod http://localhost:3000/api/links -Method Post -ContentType "application/json" -Body '{"url":"https://example.com"}'
```

Example response:

```json
{
  "code": "shlFV1q",
  "shortUrl": "http://localhost:3000/shlFV1q",
  "originalUrl": "https://example.com/",
  "visits": 0,
  "createdAt": "2026-12-25T21:15:46.124Z"
}
```

## Automated Tests

The tests need Node.js 22 or newer, but no database:

```bash
npm ci
npm test
```

GitHub Actions runs them on every push and pull request to `main`. It then builds the Docker image, starts the project with Compose, and checks that links work and survive a restart.

## Project Structure

```text
QuickLink-API/
├── .github/workflows/   # CI pipeline
├── docs/screenshots/    # Screenshots
├── public/              # Web page (HTML, CSS, JavaScript)
├── src/                 # API source code
├── tests/               # Automated tests
├── .env.example         # Settings template
├── Dockerfile           # Multi-stage image build
├── docker-compose.yml   # App, database, volume and health checks
└── Makefile             # Shortcuts for the Docker commands
```

## Author

[BaraaShreer0](https://github.com/BaraaShreer0)
