# TxHermesTranslateMessage — Translate Guard

**Auto-translate outgoing messages in Hermes Agent — write in your language, send in theirs.**

Translate Guard is a Hermes Agent plugin (agent half + desktop half in one package) that
rewrites your composer draft through a cascade of public translation engines right before
sending. The chat stores the translated message; the original stays available, and the edit
composer can flip between the two.

> **English** · [Русский](README.ru.md) · [中文](README.zh.md)

---

## What it does

| Surface | Behaviour |
|---|---|
| Composer (▾ next to the send button) | Menu with the **auto-translate** switch and the target language — 108 languages, the full Google Translate set |
| Send | The draft is translated through the engine cascade, then sent. The chat shows the translation |
| Edit composer | A small translate icon appears next to its send button; clicking swaps the editor text between the original and the translation |
| Agent messages | A button on each agent reply translates it into your incoming language (default Russian; a second click restores the original). Auto-translation of incoming messages is on by default |
| Settings ▸ Plugins ▸ Translate Guard | Both switches (outgoing/incoming) and languages, live engine health (circuit breakers), cache clearing, and a journal of the last 100 events (translations, engine failures, errors) |

Default state: **auto-translate on**, target language **English**. Every language the cascade engines
support is selectable (108 codes, ISO-639-1) — from Afrikaans to isiZulu.

## Installation

### From the desktop app (recommended)

1. Copy this repository link:

   ```
   https://github.com/syntaxerror64/TxHermesTranslateMessage
   ```

2. In Hermes Agent open **Capabilities ▸ Plugins** (or **Settings ▸ Plugins**).
3. Paste the link into the plugin **import** field and confirm.
4. Enable **Translate Guard** when the install finishes.

The app clones the repository, scans it, and installs both halves as **one** plugin entry.

### From the CLI

```bash
hermes plugins install https://github.com/syntaxerror64/TxHermesTranslateMessage
hermes plugins enable translate-guard
```

Then restart the app, or run **⌘K → Reload desktop plugins**, so the desktop half is
materialized.

## Verify the install

Four checks, in order — each one fails loudly if the half it covers is missing:

1. `hermes plugins list --plain` shows `enabled … 1.4.1 translate-guard`. If it says `disabled`, run `hermes plugins enable translate-guard` and restart the app.
2. **Settings ▸ Plugins ▸ Translate Guard** opens and shows both switches, the language pickers and the engine list with `closed` state. Empty engine list = the backend route did not mount: restart the app.
3. The **▾** menu next to the composer opens and lists 108 languages.
4. Type a sentence, click **▾ ▸ Auto-translate: on**, send it. The chat should show the target language; **Settings ▸ Plugins ▸ Translate Guard ▸ journal** records the translation with the engine that answered (`google`, `mozhi`, …). If the message went out untranslated, the journal shows the failure — usually no network to the engines.

## Usage

- The **▾** button sits to the right of the send button in the composer.
- Click it to toggle **Auto-translate** or switch the target language (the list scrolls).
- With auto-translate on, whatever you type is translated before it leaves your machine's
  composer — the chat keeps the translated text.
- After sending, open the message in the **edit composer**: the translate icon next to its
  send button flips between the translation and the original.

## Translation engines

Requests go through a cascade; the first engine that answers wins, and a failing engine is
skipped for the rest of its back-off window:

1. **Google** (translate.google.com)
2. **Mozhi** (six mirrors)
3. **SimplyTranslate**
4. **Lingva**
5. **MyMemory** (free tier has a daily character quota; the quota error is handled and the
   engine is paused instead of failing the request)

No API key is required. The first engine that answers is reported in the settings page, and a
successful translation is cached for 7 days, so repeating a message costs nothing.
**Settings ▸ Plugins ▸ Translate Guard ▸ Clear cache** drops the cache when you want the engines
asked again.

## Privacy

The text you send is transmitted to the public translation engine that answers the request
(Google, Mozhi, SimplyTranslate, Lingva or MyMemory). Nothing else leaves the machine: no
accounts, no telemetry, no plugin-side storage of your conversations. If that is not acceptable
for a message, turn auto-translate off before sending.

## How the plugin is built

```
plugin.yaml              ← Hermes plugin manifest
__init__.py              ← agent-side entry point (registers the dashboard API)
dashboard/manifest.json  ← dashboard/API declaration (hidden tab, REST only)
dashboard/plugin_api.py  ← FastAPI router: POST /translate (+ /engines, /cache/clear, /logs)
desktop/plugin.js        ← desktop half: composer menu, send middleware, edit toggle, settings page
```

The desktop half is not copied by hand: the app materializes `plugins/translate-guard/desktop/`
into its own `desktop-plugins/` directory with a `.hermes-package.json` marker, which is what
keeps the plugin a **single** entry in the plugins list.

### HTTP API

`POST /api/plugins/translate-guard/translate`

```json
{ "text": "привет, как дела?", "to": "en" }
```

```json
{ "text": "hi, how are you?", "engine": "google", "ms": 412, "cached": false }
```

`GET /api/plugins/translate-guard/engines` — engine circuit-breaker state. Also `POST /cache/clear`, `GET /logs`, `POST /logs/clear`.

## Requirements

- Hermes Agent **0.21.6 or newer** with plugin support (desktop app or CLI) — the settings page uses `ctx.registerSettingsPage`, added in that release.
- Python 3.10+ (uses the Hermes runtime; `httpx` and `fastapi` ship with it).
- Network access to the translation engines listed above.

## Troubleshooting

**The menu does not open.** Update the plugin and run **⌘K → Reload desktop plugins** (or
restart the app). Older builds shipped a trigger guard that stopped the menu from opening.

**Messages go out untranslated.** The plugin fails open on purpose: if the backend does not
answer within the timeout, the message is sent as written and a warning toast appears. Check
that the Hermes backend is running (the desktop log shows `ECONNREFUSED 127.0.0.1:9119` while
it restarts) and try again.

**The cache button returns 404 after updating the plugin.** The backend mounts a plugin's
routes once, at startup, and does not rescan an already-mounted plugin. Restart the app (or the
Hermes backend) after updating, then the new route is live.

**Translation is slow or empty.** One engine may be rate-limited or down; the cascade skips it
and moves on. The settings page shows which engines are open. MyMemory's free daily quota is
exhausted fastest.

## Uninstall

```bash
hermes plugins remove translate-guard
```

Then remove the stale `desktop-plugins/translate-guard/` directory if the app leaves it behind,
and restart.

## License

MIT — see [LICENSE](LICENSE).

---

[Русская версия](README.ru.md) · [中文版本](README.zh.md)
