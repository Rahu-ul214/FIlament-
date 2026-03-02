# SpoolVault – Lindner Filament Inventory

A mobile-first PWA for managing 3D printing filament inventory with Firebase real-time sync, barcode scanning, and optional AI label capture.

## Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Configure Firebase

Copy `.env.example` to `.env` and fill in your Firebase Realtime Database credentials:

```bash
cp .env.example .env
```

Edit `.env`:

```
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_DATABASE_URL=https://your_project-default-rtdb.firebaseio.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

> **Firebase setup**: Create a project at [console.firebase.google.com](https://console.firebase.google.com), enable Realtime Database (start in test mode for development), and copy the config from Project Settings → General → Your apps → SDK setup.

### 3. Run locally

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser (or on your phone via your local network IP).

### 4. Build for production

```bash
npm run build
npm run preview
```

## Features

- **Team login** – simple dropdown, no password required
- **Live inventory** – real-time sync via Firebase Realtime Database
- **Item types** – Unopened Boxes and Opened Spools
- **Batch add** – create multiple box items with auto-numbered serials
- **Barcode scanning** – uses `BarcodeDetector` API (Chrome on Android/desktop)
- **AI label capture** – sends camera frame to Anthropic Claude for label parsing
- **Bulk delete** – multi-select and delete items
- **PWA** – installable on Android/iOS home screen

## AI Capture (Optional)

1. Open ⚙️ Settings
2. Enter your [Anthropic API key](https://console.anthropic.com/)
3. On the Camera screen, tap **AI Capture** to analyze the label

> Your API key is stored only in your browser's `localStorage` and is never sent anywhere except Anthropic's API.

## Tech Stack

- **Vite + React + TypeScript**
- **Tailwind CSS**
- **Firebase Realtime Database**
- **BarcodeDetector API** (with manual fallback)
- **Anthropic Messages API** (optional, key stored in browser)

## Firebase Data Model

```
inventory/
  <id>/
    type: "box" | "spool"
    brand: string
    material: "PLA" | "PETG" | "ABS" | "TPU" | "Nylon" | "ASA" | "PC"
    color: string
    weightGrams: number
    serial: string
    diameter: number        (spool only)
    remainingPct: number    (spool only, 0–100)
    aiDetected: boolean
    aiSource: "BARCODE" | "AI" | null
    createdBy: string
    createdAt: timestamp
    updatedAt: timestamp

users/
  <uid>/
    name: string
    lastSeen: timestamp
    status: "online" | "offline"
```
