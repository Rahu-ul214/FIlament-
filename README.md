# SpoolVault – Lindner Filament Inventory

A lightweight, mobile-first web app for tracking 3D-printing filament inventory (unopened boxes + opened spools) with live team sync via Firebase Realtime Database, plus a camera "dual-scan" workflow that reads barcodes and uses Claude/Anthropic Vision to extract label details.

## Features

- 👥 **Team login** – dropdown selection (no password required) for Benjamin, Christian, Rahul
- 📦 **Vault** – live inventory synced with Firebase RTDB; filter by All / Boxes / Spools; search by brand/material/color/serial
- ➕ **Add/Edit** – CRUD modal with dynamic fields based on item type; batch quantity for boxes
- 🗑️ **Delete** – quick-delete list for all inventory items
- 📷 **Camera** – dual-scan: barcode detection (BarcodeDetector API) + AI label extraction (Claude Vision via server-side Cloud Function)

## Stack

- **Frontend**: React + TypeScript + Vite (`apps/web/`)
- **Backend**: Firebase Cloud Functions in TypeScript (`functions/`)
- **Database**: Firebase Realtime Database (`inventory-90afa`)
- **AI**: Anthropic Claude (server-side only, key stored as Function secret)

---

## Setup

### Prerequisites

- Node.js 18+
- Firebase CLI: `npm install -g firebase-tools`
- Firebase project `inventory-90afa` (or update `.firebaserc`)

### Install dependencies

```bash
npm install
```

This installs root, `apps/web`, and `functions` workspaces.

### Configure Firebase

```bash
firebase login
firebase use inventory-90afa
```

### Configure the Firebase web config (API key)

The frontend reads Firebase config from environment variables. Create `apps/web/.env.local` with your project's values (get them from the Firebase console under **Project Settings → Your apps → SDK setup and configuration**):

```bash
# apps/web/.env.local
VITE_FIREBASE_API_KEY=AIzaSy...your-actual-key...
VITE_FIREBASE_AUTH_DOMAIN=inventory-90afa.firebaseapp.com
VITE_FIREBASE_DATABASE_URL=https://inventory-90afa-default-rtdb.firebaseio.com/
VITE_FIREBASE_PROJECT_ID=inventory-90afa
VITE_FIREBASE_STORAGE_BUCKET=inventory-90afa.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:abcdef
```

> **Note**: Firebase web API keys are safe to include in client-side code and `.env.local` (not secret). They identify your project but access is controlled by Firebase Security Rules.

### Set the Anthropic API key (server-side secret — do NOT paste keys here)

```bash
firebase functions:secrets:set ANTHROPIC_API_KEY
# You will be prompted to enter the key value securely
```

Optionally set a model override (default is `claude-3-5-haiku-20241022`):

```bash
firebase functions:secrets:set ANTHROPIC_MODEL
# Enter: claude-3-5-sonnet-20241022  (or any supported model)
```

---

## Running locally

### Start the Vite dev server (frontend only)

```bash
npm run dev
```

Visit [http://localhost:5173](http://localhost:5173).

> **Note**: In dev mode the app calls the deployed Cloud Function at `/visionExtract`. To test the function locally, start the emulator suite (see below) and update `VITE_FUNCTIONS_BASE_URL` in `apps/web/.env.local`.

### Start the Firebase emulator suite (full-stack local dev)

```bash
npm run emulate
```

Then in a separate terminal:

```bash
# Point the frontend at the local function emulator
echo "VITE_FUNCTIONS_BASE_URL=http://localhost:5001/inventory-90afa/us-central1" > apps/web/.env.local
npm run dev
```

---

## Building

```bash
npm run build
```

Builds both `apps/web` (Vite) and `functions` (TypeScript).

---

## Deploying

### Deploy everything

```bash
npm run deploy
```

### Deploy only Cloud Functions

```bash
npm run deploy:functions
```

### Deploy only Hosting

```bash
npm run deploy:hosting
```

---

## Firebase Realtime Database rules

The app requires read/write access to the `inventory` node. Example permissive rules (tighten for production):

```json
{
  "rules": {
    "inventory": {
      ".read": true,
      ".write": true
    }
  }
}
```

Set these in the Firebase console under **Realtime Database → Rules**.

---

## Limitations & notes

- **Dropdown login is NOT secure** – anyone can pick any name. This is intentional for a small trusted team workflow. Do not use for sensitive data.
- The selected team member name is stored in `sessionStorage` only (cleared when the tab closes).
- The Anthropic API key is stored exclusively as a Firebase Function secret and is never exposed to the browser.
- Barcode detection uses the browser's native `BarcodeDetector` API (Chrome/Edge on Android/desktop). It is not available in Firefox or Safari without a polyfill.