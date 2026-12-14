# Cardinal & Ballistica Engine Context

Reference for what is possible in Ballistica (BombSquad 1.7.61 / build 22767 / protocol 36) and how Cardinal's server, tournament, tier, bot, and API systems fit together.

---

## 1. Engine Constraints (What Is & Is Not Possible on a Headless Server)

### What IS possible (Server-side via `dist/ba_root/mods/`)
- **Startup & Discovery**: `baenv.configure()` puts `dist/ba_root/mods` first on `sys.path`. `MetadataSubsystem` (`babase._meta`) scans `# ba_meta require api 9` and `# ba_meta export babase.Plugin` / `bascenev1.GameActivity`. `loader.py` runs when `App` reaches `RUNNING`.
- **Monkey-Patching**: `patches.patch_method(obj, attr, initial=False)` can wrap methods on `bascenev1.Session`, `DualTeamSession`, `Activity`, `GameActivity`, `ScoreScreenActivity`, `Map`, `PlayerSpaz`, `PowerupBox`, `Stats`, `PlayerRecord`, `_lobby.Chooser`, `bascenev1._hooks`, and `baclassic._servermode.ServerController`.
- **In-Game Nodes & HUD**: Server can spawn `bascenev1.newnode("text" | "image" | "math" | "terrain" | "region" | "shield" | "locator" | ...)` using built-in textures/meshes/sounds, attach floating `Text` to `spaz.node.torso_position`, and send `bascenev1.broadcastmessage(..., clients=[cid], transient=True)` or `bascenev1.chatmessage(...)`.
- **Chat Filtering & Commands**: `bascenev1._hooks.filter_chat_message(msg, client_id)` intercepts all chat (host has `client_id == -1`). Returning `None` suppresses broadcast.
- **Session & Match Control**: Custom `Session` subclasses (e.g. `TournamentSession(DualTeamSession)`) can override `on_player_request`, `on_team_join`, `handlemessage(PlayerReadyMessage)`, `_switch_to_score_screen`, and switch sessions via `bascenev1.new_host_session(...)`.
- **Player & Device Info**: `bascenev1.get_game_roster()` and `_bascenev1` expose `client_id`, `account_id` (`a-XXX` V2 IDs on protocol 36), `display_string`, `get_client_ip(cid)`, `get_client_ping(cid)`, `get_client_public_device_uuid(cid)`, and `disconnect_client(cid, ban_time=...)`.
- **Combat & Gameplay Events**:
  - `HitMessage` on `PlayerSpaz`: `hit_type` (`'punch'`, `'explosion'`, `'impact'`, etc.), `get_source_player(Player)`.
  - `PlayerDiedMessage` on `GameActivity`: `killed`, `how` (`DeathType`: `GENERIC`, `OUT_OF_BOUNDS`, `IMPACT`, `FALL`, `REACHED_GOAL`, `LEFT_GAME`), `getplayer()`, `getkillerplayer()`, plus `PlayerSpaz.last_player_held_by` and `last_player_attacked_by`.
  - `Stats.player_scored(..., kill=False)` for non-kill objectives (flags, goals, holds); `PlayerRecord._multi_kill_count` for multi-kills.
- **Threading Rule**: All `bascenev1` / `babase` scene/node/message calls MUST run on the game logic thread. Background threads must marshal back via `babase.pushcall(..., from_other_thread=True)` inside `with babase.ContextRef.empty():`.

### What IS NOT possible (Server-only limitations)
- **No custom client UI (`bauiv1`)**: Connected players run their own unmodified BombSquad clients; server mods cannot push custom `bauiv1` windows, buttons, or modals to remote clients. All in-game server interaction happens via chat `/commands`, lobby `Chooser` inputs, or screen/chat messages.
- **No custom client textures/meshes/sounds**: Clients only have stock `ba_data` assets unless they install client mods. Server-created `text`/`image` nodes must stick to built-in textures/fonts.
- **No direct memory sharing across processes**: Game, Discord bot, and HTTP API are 3 separate OS processes. They communicate via disk (`Storage` JSON files under `dist/ba_root/mods/database/` with `fcntl.flock` on `.lock` sidecars) or localhost UDP (`server/notify.py` -> `9002`, `discord_bot/client.py` -> `9001`).

---

## 2. Cardinal Subsystems (`dist/ba_root/mods/`)

### Core & Auth (`server/`, `roles/`, `commands/`)
- `server/_config.py`: Merges `dist/ba_data/python/mods_config_template.json` into root `mods_config.json`, auto-generates `api.jwt_secret`, `api.master_token`, `api.secret_code`.
- `roles/_roles.py`: `Authority` (`USER=0`, `WHITELIST=1`, `ADMIN=2`, `LEADER=3`, `HOST=10`) keyed by `a-XXX` (in-game) or Discord ID (bot).
- `commands/`: `/stats` (`/rank [cid]`), `/top`, `/list`, `/pb`, `/pm`, `/ping`, `/character`, `/ready`, `/mpause`, `/link <code>`, plus admin/leader commands.

### Tier System (`tiers/` — Casual/Public Only)
- Isolated from `stats/` (`stats/` only handles `TOURNAMENT_MATCH` per-season stats).
- `tiers/storage.py`: Active season in `database/tiers/current.json`, archived 60-day seasons in `database/tiers/seasons/<id>.json`. Downward soft reset on rollover (`S->A`, `A->B`, `B->C`, `C->D`, `D->D`). Lazy 14-day inactivity decay for `A`/`S` (`-10`/day down to `1450`). Controlled by `tiers.enable` in `mods_config.json`.
- `tiers/tracker.py` & `tiers/engine.py`: Zero-polling event tracker; requires `>= 3` players; anti-farm `0.25x` gain scaling for `A`/`S` in 3-player lobbies vs `D`/`C`; 5-game `U` calibration (capped at `B`); `45`-pt demotion hysteresis; `S` requires `>= 1850` and top 5%; archetypes (`All-Rounder`, `Brawler`, `Demolitionist`, `Clutch`, `Playmaker`); `>= 3` hot streaks; minimal `[S]`–`[U]` overhead tag; `utilities/team_balancer.py` balances by rating.

### Tournament System (`tournament/`, `discord_bot/`)
- `tournament/storage.py`: `Seasons` (`seasons.json`), per-season `registrations.json`, `brackets.json`, `rounds/`, `waitlist.json`, `votes.json`, `stats.json`. Global `linked.json`, `match_threads.json`, `ready_panels.json`, `bench_panels.json`, `queue/`.
- `tournament/manager.py`: `/ready` readiness (`max(1, len(mains)-1)` per team), UUID-as-flag (`uuid_silent_changes=2`, `uuid_grace_hours=48`), bench activation cascades, `/mpause`.
- `discord_bot/`: Detached self-healing `discord.py` bot (`launcher.py`, `bot.py`, `runtime.py`, `events.py`, `held_posts.py`, `cogs/*`).

### HTTP API (`api/`)
- Detached self-healing `aiohttp` server (`api/main.py`, `api/app.py`) with `cloudflared` tunnel (`api/cloudflared.py`).
- Auth: Master token (`Authorization: Bearer`), HS256 JWT (Bearer or `admin_session` HttpOnly cookie), `revoked.json`. Admin routes gated by `api/auth.py::require_admin`. CORS allows `GET, POST, DELETE, OPTIONS` for `config.api.frontend_url`.
- Endpoints under `/v1`:
  - `GET /v1/health`
  - `POST /v1/auth/login`, `POST /v1/auth/logout`, `GET /v1/auth/discord/url`, `GET /v1/auth/discord/callback` (sets cookie and 302 redirects to `frontend_url` if configured), `GET /v1/auth/whoami`, `POST /v1/auth/link-request`, `POST /v1/auth/refresh`
  - `GET /v1/seasons`, `GET /v1/seasons/{id}`, `GET /v1/hall-of-fame`, `GET /v1/seasons/{id}/teams`, `GET /v1/seasons/{id}/teams/{team_id}`, `GET /v1/seasons/{id}/teams/{team_id}/record`, `/rounds`, `/matches`, `/group-stage`, `/placements`, `/stats`, `/waitlist`
  - `GET /v1/tiers` (`?limit=`), `GET /v1/tiers/{account_id}` (active Tier Season leaderboard & player lookup)
  - Authenticated (`api/routes/teams.py`): `GET /v1/me/team`, `GET /v1/me/waitlist`, `POST /v1/seasons/{id}/teams`, `/teams/{team_id}/{accept,decline,leave,dissolve,invite,kick}`, `DELETE /v1/seasons/{id}/waitlist`
  - Admin (`require_admin`): `GET /v1/admin/links`, `POST /v1/seasons/{id}/matches/{key}/win/{idx}`, `POST /v1/seasons/{id}/players/{discord_id}/uuid`
- All `PLAN.md` Sections (Pre-tasks A–C, Section 4, Tournament Upgrades) are implemented.
