<p align="center">
  <img src="frontend/public/logo.svg" width="96" alt="">
</p>

<h1 align="center">Pandaroo</h1>

<p align="center">Know which Bambu Lab filament you have left.</p>

![The inventory on a computer and the AMS page on a phone](docs/preview.png)

Pandaroo reads the spools in your AMS and remembers what is left on each one, even after you take it out. You host it at home and open it from your phone or your computer.

- Find a spool by color
- See how many grams are left
- Check what is loaded in each AMS
- Spot the colors you don't have
- Follow how much filament you use
- Ask an AI assistant about your stock, with the [MCP server](#mcp-server)

It works with Bambu Lab printers that have an AMS, and with genuine Bambu Lab spools.

> **Beta.** Pandaroo can still have bugs. Back up your data folder before you update.

## Install

With Docker:

```bash
docker run -d --name pandaroo \
  -p 4000:4000 \
  -v $(pwd)/data:/data \
  ghcr.io/piitaya/pandaroo:beta
```

Or with Docker Compose:

```yaml
services:
  pandaroo:
    image: ghcr.io/piitaya/pandaroo:beta
    container_name: pandaroo
    restart: unless-stopped
    ports:
      - "4000:4000"
    volumes:
      - ./data:/data
```

Then open [http://localhost:4000](http://localhost:4000).

On your phone, open the address of your server instead of `localhost`. On an iPhone, use _Share → Add to Home Screen_ in Safari to open Pandaroo like an app.

| Image tag       | What you get                           |
| --------------- | -------------------------------------- |
| `beta`          | The latest beta, recommended for now   |
| `latest`        | The latest stable release, none so far |
| `edge`          | The latest commit on `main`, unstable  |
| `0.1.0-beta.24` | One exact version, here as an example  |

## Add your printer

1. On the printer's touchscreen, note the serial number (_Settings → Device_), then the IP address and the access code (_Settings → Network → LAN-only mode_).
2. In Pandaroo, open **Settings**, tap **Add a printer** and fill in the form.
3. Load a Bambu Lab spool in the AMS. It appears in the inventory once the printer has read its tag.

If the printer does not connect, the AMS page tells you why:

| Message                  | What to check                                                             |
| ------------------------ | ------------------------------------------------------------------------- |
| Invalid access code      | The access code in the settings                                           |
| Printer unreachable      | The IP address, that the printer is on, and that port 8883 is not blocked |
| No response from printer | The serial number in the settings                                         |

## How spools are recognized

Every genuine Bambu Lab spool has an RFID tag with the exact reference of its filament. Pandaroo looks it up in [`piitaya/bambu-filaments`](https://github.com/piitaya/bambu-filaments), a catalog maintained by the community. It never guesses from a name or a color.

If a Bambu Lab filament is missing from the catalog, Pandaroo says so and gives you a link to report it. Spools without a tag, or from another brand, show up in the AMS but are not added to the inventory.

## MCP server

Pandaroo has a read-only [MCP](https://modelcontextprotocol.io) server, so an AI assistant can answer questions about your real stock. Its address is your Pandaroo address followed by `/mcp`, and you can copy it from the settings.

Claude Code:

```bash
claude mcp add --transport http pandaroo http://localhost:4000/mcp
```

Cursor (`.cursor/mcp.json`) and other apps configured with JSON:

```json
{ "mcpServers": { "pandaroo": { "url": "http://localhost:4000/mcp" } } }
```

Codex (`~/.codex/config.toml`):

```toml
[mcp_servers.pandaroo]
url = "http://localhost:4000/mcp"
```

| Tool             | What it returns                                      |
| ---------------- | ---------------------------------------------------- |
| `list_spools`    | Your spools, what is left on each and where they are |
| `get_spool`      | One spool and its recent history                     |
| `get_ams_state`  | What is in every AMS slot                            |
| `search_catalog` | Bambu Lab filaments, with the reference to buy       |

Printer access codes are never returned.

## Security and remote access

Pandaroo has no login. Anyone who can open it can change your inventory, so keep it on your home network and don't open its port to the internet.

To use it from outside, put it behind a reverse proxy that asks for a login. Pandaroo sends you back to the login page when your session expires. Two settings to check on the proxy:

- Don't cache HTML pages.
- Live updates use a connection to `/api/events` that stays open. Turn buffering off for it and allow a long read timeout. For nginx, that is `proxy_buffering off;` and `proxy_read_timeout 1h;`.

Pandaroo only connects to your printers and to GitHub, once a day, to update the filament catalog. It sends no usage data. Your data stays in the `data` folder, including the printer access codes, in `config.json`.

## Options

Set these as environment variables:

| Variable     | Default   | What it does                                                 |
| ------------ | --------- | ------------------------------------------------------------ |
| `PORT`       | `4000`    | Port of the web page                                         |
| `HOST`       | `0.0.0.0` | Address to listen on                                         |
| `DATA_DIR`   | `./data`  | Folder for the database and the settings (`/data` in Docker) |
| `LOG_LEVEL`  | `info`    | `fatal`, `error`, `warn`, `info` or `debug`                  |
| `LOG_FORMAT` | `pretty`  | `json` for logs that another tool will read                  |

## Development

You need Node.js 20 or newer.

```bash
npm install
npm run dev
```

The app is then on [http://localhost:5173](http://localhost:5173). For a production build, use `npm run build && npm start`.

- `backend/`: Fastify, SQLite with Drizzle, and one MQTT connection per printer.
- `frontend/`: React, Vite and Mantine.
- `shared/`: the types used by both.

The API is documented at `/docs` on your install. To add spools from your own NFC reader, send them to `POST /api/spools/scan`.

## License

MIT, see [LICENSE](LICENSE).
