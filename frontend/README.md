# MNNIT FC — frontend

React 19 + TypeScript + Vite. Talks to the Spring Boot backend in the parent folder.

## Run

1. Start the backend (port 8080) with `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET` set.
2. In this folder:

```sh
npm install
npm run dev        # http://localhost:3000
```

The dev server runs on port 3000 because that's the origin the backend's CORS config allows,
and it proxies `/api` to `http://localhost:8080` (override with `VITE_API_PROXY`).
For a deployed build, set `VITE_API_URL` to the backend's base URL and run `npm run build`.

## Structure

```
src/
  lib/          api client (JWT in localStorage; publicApi sends no token), DTO types, labels, date formats, hooks
  auth/         session context: restores the session via /api/auth/me; player vs admin login modes
  components/   public site layout, admin console shell, match/tournament/player cards, pitch, form controls
  pages/        login (player / admin), register (3 steps), my player page
  pages/site/   public site: home, tournaments, tournament page, players, player page, honours
  pages/admin/  approvals, tournaments (manage groups, teams, squads, fixtures, results, awards), players
  styles/       index.css: design tokens and base components; site.css: public site and admin tools
```

## Who sees what

- **Anyone** sees the public site at `/`: ongoing and past tournaments, fixtures, results, tables, players, honours.
- **Player login** (`/login?as=player`) opens `/me`, the player's own page.
- **Admin login** (`/login?as=admin`) opens the console at `/admin`. Non-admins are turned away.
- The **super admin** (the seeded main admin) also gets an **Admins** page to make players admins or remove admins.
  Nobody can change the super admin. Regular admins never see that page.
- Only the super admin can **create or delete** a tournament. Regular admins manage everything inside one
  (groups, teams, squads, fixtures, results, awards, details).
- An admin is also a player: the account menu and console sidebar switch between `/me` and `/admin`
  without signing in again.

## Screens and the endpoints they use

| Screen | Who | Endpoints |
|---|---|---|
| Home, tournaments, players, honours | everyone | `GET /api/public/home`, `/tournaments`, `/tournaments/{id}`, `/players`, `/players/{id}`, `/awards` |
| Sign in | everyone | `POST /api/auth/login`, `GET /api/auth/me` |
| Request access | everyone | `POST /api/auth/register` |
| My player page | players, admins | `GET /api/player/me`, `GET /api/public/players/{profileId}` |
| Approvals | admins | `GET /api/admin/pending-requests`, `PUT /api/admin/approve-request/{reg}`, `PUT /api/admin/reject-request/{reg}` |
| Tournaments | admins (create/delete: super admin) | `POST/PUT/DELETE /api/admin/tournaments`, groups, teams, squads, matches, results, awards under `/api/admin` |
| Admins | super admin | `GET /api/super-admin/members`, `PUT /api/super-admin/members/{reg}/role` |
| Players | admins | `GET/POST /api/admin/players`, `GET /api/admin/player-stats/{reg}` |
