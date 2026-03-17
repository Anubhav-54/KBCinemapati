
# Kaun Banega Cinemapati (KBC-style)

A simple web app for running a **Fastest Finger First** round:

- **Host / Projector screen**: shows question + options, QR for joining, answer count, and **Top 10 fastest correct**
- **Team screen (phone)**: join by room code/QR and answer quickly
- 5 questions included (edit easily)

## Run (local)

Open a terminal in `d:\PBL\KBC`:

```bash
npm install
npm run dev:server
```

In a second terminal:

```bash
npm run dev:client
```

Then open:

- Host screen: `http://localhost:5173/host`
- Join screen: `http://localhost:5173/join`

## Deploy (so teams can join from anywhere)

If teams are **not on the same Wi‑Fi**, you must deploy this as a public website.

This repo can be deployed as **one app** (Node server serves the built React client):

1) Build client:

```bash
npm run build
```

2) Start server:

```bash
npm run start
```

On a hosting platform (Render / Railway / Fly.io):

- **Build command**: `npm install && npm run build`
- **Start command**: `npm run start`

After deploy, open:

- `/host` on the projector screen
- teams scan the QR (it will point to your public domain automatically)

## Customize questions

Edit:

- `server/questions.json`

## Add your logos (for Login/Registration screens)

Place these files in:

- `client/public/accolade-logo.png`
- `client/public/kbc-cinemapati-logo.png`

Then the Login and Registration pages will automatically show your images.

## Notes for real event Wi‑Fi

- Run both server + client on the **host laptop**
- Let teams connect to the same Wi‑Fi
- Set `VITE_SERVER_URL` in `client` if teams must hit a LAN IP (example: `http://192.168.1.20:5174`)

=======
# Kaun Banega Cinemapati (KBC-style)

A simple web app for running a **Fastest Finger First** round:

- **Host / Projector screen**: shows question + options, QR for joining, answer count, and **Top 10 fastest correct**
- **Team screen (phone)**: join by room code/QR and answer quickly
- 5 questions included (edit easily)

## Run (local)

Open a terminal in `d:\PBL\KBC`:

```bash
npm install
npm run dev:server
```

In a second terminal:

```bash
npm run dev:client
```

Then open:

- Host screen: `http://localhost:5173/host`
- Join screen: `http://localhost:5173/join`

## Deploy (so teams can join from anywhere)

If teams are **not on the same Wi‑Fi**, you must deploy this as a public website.

This repo can be deployed as **one app** (Node server serves the built React client):

1) Build client:

```bash
npm run build
```

2) Start server:

```bash
npm run start
```

On a hosting platform (Render / Railway / Fly.io):

- **Build command**: `npm install && npm run build`
- **Start command**: `npm run start`

After deploy, open:

- `/host` on the projector screen
- teams scan the QR (it will point to your public domain automatically)

## Customize questions

Edit:

- `server/questions.json`

## Add your logos (for Login/Registration screens)

Place these files in:

- `client/public/accolade-logo.png`
- `client/public/kbc-cinemapati-logo.png`

Then the Login and Registration pages will automatically show your images.

## Notes for real event Wi‑Fi

- Run both server + client on the **host laptop**
- Let teams connect to the same Wi‑Fi
- Set `VITE_SERVER_URL` in `client` if teams must hit a LAN IP (example: `http://192.168.1.20:5174`)


