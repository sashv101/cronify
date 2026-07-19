# Cronify

A visual cron builder — pick a time and a repeat pattern, get the crontab
expression, a plain-English summary, and the next few run times. No field-
memorizing required.

Live at: `https://<your-username>.github.io/<repo-name>/` (once Pages is enabled — see below).

## How it's built

- `index.html` — the UI (no framework, no build step)
- `cron-lib.js` — pure scheduling logic (cron field construction, matching,
  next-run simulation), loaded by `index.html` and also required directly by
  the tests. No DOM dependencies, so it's fully unit-testable.
- `tests/cron-lib.test.js` — unit tests using Node's built-in test runner
- `.github/workflows/ci.yml` — runs tests on every push and pull request
- `.github/workflows/deploy.yml` — deploys `index.html` + `cron-lib.js` to
  GitHub Pages on every push to `main`, after tests pass

There is no backend and no network calls — everything runs client-side in
the browser. No data is collected or stored.

## Running locally

Just open `index.html` in a browser — no server or build step needed.

## Running tests

```bash
npm test
```

## Deploying

1. Push this repo to GitHub.
2. In the repo settings, go to **Settings → Pages** and set the source to
   **GitHub Actions**.
3. Push to `main` — the `deploy.yml` workflow will run the tests, then
   publish automatically. Your site will be live at
   `https://<your-username>.github.io/<repo-name>/`.

To use a custom domain, add it under **Settings → Pages → Custom domain**
once the first deploy succeeds.

## Contributing / making changes

Because the scheduling logic lives in `cron-lib.js` separately from the UI,
you can change how the calendar math works (e.g. add a new repeat pattern)
without touching any DOM code, and the existing tests will catch regressions.
Add a matching test in `tests/cron-lib.test.js` for any new behavior.

## License

MIT — see [LICENSE](./LICENSE).
