# TF2 trading monitor — portfolio edition

A small, runnable Node.js sample derived from my TF2 trading monitor. It demonstrates inventory valuation in integer scrap units, exact-denomination payment selection, trade-offer preflight checks, and an English admin status view.

This public extract uses synthetic inventory and permission snapshots. It never contacts Steam, Backpack.tf or Quicksell and cannot place or accept trades. Its default CLI demo is fully offline; an optional read-only Telegram adapter can display the same fixture status in a private chat. It does not claim production uptime, successful trades, or profitability.

## Run

Node.js 20 or newer; no dependencies or credentials are required.

```bash
npm start
npm test
```

## What is included

- `inventory.js`: metal/key valuation and payment selection adapted from the deployed v2 engine; a duplicate-asset guard is added in this sample.
- `admin-view.js`: English, text-only adaptation of the original Telegram admin status renderer.
- `trade-preflight.js`: the separate hardened preflight revision, with English errors. It checks exchange-link structure, available items, asset identity, amounts and bilateral permissions.
- `demo.js`: offline end-to-end scenario using synthetic inputs.
- Tests cover core denomination, duplicate, malformed-offer and permission boundary cases.

The production monitor also contains private deployment configuration, marketplace connectors, Steam session handling, scheduling, data persistence and Telegram delivery. Those components are intentionally excluded. The optional Telegram sample only displays synthetic status and has no access to live trading state. This extract is not an installation guide for live trading.

## Design

```
Synthetic inventory -> integer valuation -> payment selection
                                      -> trade preflight
                                      -> English status view
```

The preflight validates the supplied snapshot but cannot guarantee a real exchange will settle. For production, authentication, rate-limit handling, durable reservations, inventory freshness, and exchange settlement would all require independent integration tests.

## Optional Telegram status bot

Supply a separately created demo bot's token and your own private Telegram chat ID via the environment. Never commit these values. For example, locally set the variables with your shell; the following blank PowerShell template contains no credentials:

```powershell
$env:TELEGRAM_BOT_TOKEN = ""
$env:TELEGRAM_ALLOWED_CHAT_ID = ""
# Fill both values locally before running:
npm run telegram
```

The adapter accepts only the configured private chat and its user. Commands: /start, /status, /help. Buttons: Refresh status and About demo. All content is English; status values are explicitly synthetic and no trade operations exist. Automated tests inject a mock Telegram transport; a live Telegram connection has not been verified. This optional demo uses Node.js built-in fetch rather than third-party dependencies.
