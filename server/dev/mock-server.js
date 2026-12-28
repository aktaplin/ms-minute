'use strict';

// Local design sandbox: serves a canned report so the page can be redesigned
// without MLB/Anthropic/YouTube/Odds calls, API keys, or the SQLite cache.
// Run with `npm run dev:mock` from the repo root. Edit mock-report.json and
// refresh the page — the file is re-read on every request.
//
// Every edition serves the same Mariners report; only the theme, masthead and
// picker change, which is exactly what you need for checking team theming.

const fs = require('fs');
const path = require('path');
const express = require('express');
const { TEAM_CONFIGS } = require('../lib/mlb');

const PORT = process.env.PORT || 3001;
const app = express();

app.get('/api/health', (req, res) => res.json({ status: 'ok', mock: true }));

app.get('/api/teams', (req, res) => {
  const teams = Object.entries(TEAM_CONFIGS).map(([key, c]) => ({
    key,
    name: c.name,
    abbr: c.abbr,
    divisionName: c.divisionName,
    brandTitle: c.brandTitle,
    edition: c.edition,
    theme: c.theme,
  }));
  res.json({ teams });
});

app.get('/api/report', (req, res) => {
  try {
    const raw = fs.readFileSync(path.join(__dirname, 'mock-report.json'), 'utf8');
    res.json(JSON.parse(raw));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Mock API on http://localhost:${PORT} (no external calls)`);
});
