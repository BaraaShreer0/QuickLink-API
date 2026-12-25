# QuickLink-API

A Dockerized URL shortener with click statistics, built with Node.js, Express and PostgreSQL.

> **Status:** under development. Build and run instructions will be added as each part is completed.

## Planned Features

- Turn a long `http` or `https` URL into a short link
- Redirect visitors from the short link to the original URL
- Count the visits of every short link
- Show all links and their visit counts on a simple web page
- Report the health of the application and its database connection

## Tech Stack

- Node.js (LTS) and Express
- PostgreSQL
- HTML, CSS and JavaScript (no framework)
- Docker and Docker Compose
- GitHub Actions

## Project Structure

```text
QuickLink-API/
├── .github/workflows/   # CI pipeline
├── docs/screenshots/    # Screenshots used in the documentation
├── public/              # Web page (HTML, CSS, JavaScript)
├── src/                 # API source code
├── tests/               # Automated tests
├── .gitignore
├── package.json
└── README.md
```

## Author

[BaraaShreer0](https://github.com/BaraaShreer0)
