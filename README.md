# Employee Management

A small employee directory with add, edit, delete, search, department filtering, and summary counts. Employee records are saved by the Node server in `data/employees.json` and seeded with sample records on first launch.

## Requirements

- Node.js 18 or newer

## Run

From the project directory:

```powershell
npm start
```

Open `http://localhost:3000`. To use another port, set the `PORT` environment variable before starting the server.

The app uses only Node.js built-in modules; no dependency installation is needed. The JSON file is a lightweight local database for this small app, not a substitute for a production database.