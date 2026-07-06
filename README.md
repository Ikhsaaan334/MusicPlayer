<div align="center">
  <h1>▦ SCHALE.OS Music Player</h1>
  <p><i>A Blue Archive inspired, open-source web music player.</i></p>

  <!-- Badges -->
  <p>
    <img src="https://img.shields.io/badge/Next.js-14-black?style=for-the-badge&logo=next.js" alt="Next.js" />
    <img src="https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white" alt="SQLite" />
    <img src="https://img.shields.io/badge/TailwindCSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="Tailwind" />
  </p>
</div>

---

[🇮🇩 Baca dalam Bahasa Indonesia](#-versi-bahasa-indonesia)

## 🌟 Overview
**SCHALE.OS Music Player** is an open-source, locally hosted web music player themed after *Blue Archive's* Schale OS. It allows you to search and stream music directly from YouTube (ad-free) as well as upload your own local audio files. It features a beautiful glassmorphism UI, local database management for your playlists, history, and liked songs, and smooth animations.

## ✨ Features
- **YouTube Streaming (No Ads):** Uses `yt-dlp` to extract and stream direct audio from YouTube videos seamlessly.
- **Local Audio Upload:** Support for uploading your own local audio files directly into the player.
- **Schale OS Aesthetics:** A stunning, responsive glassmorphism UI inspired by Blue Archive, complete with smooth animations (Framer Motion).
- **Dark/Light Mode:** Integrated theme switching for day and night viewing.
- **Local Data Management:** Playlists, Play History, and Liked Songs are saved locally using SQLite and Drizzle ORM.
- **Fixed Layout:** Desktop-like application layout with scrolling constrained only to lists (tracklist and queue), maintaining a fixed player bar and navigation.

## 💻 Prerequisites
Ensure you have the following installed before running the application:
1. **[Node.js](https://nodejs.org/en)** (v20+ LTS recommended).
2. **[FFmpeg](https://ffmpeg.org/download.html)**: Required by `yt-dlp` to process audio extraction.
   - *Windows:* Download from [gyan.dev](https://www.gyan.dev/ffmpeg/builds/) and ensure the `bin/` folder is added to your `PATH` environment variable.
   - *macOS:* `brew install ffmpeg`
   - *Linux:* `sudo apt install ffmpeg`

## 🛠️ Installation & Setup

1. **Clone the repository and open the directory**
   ```bash
   git clone <your-repo-url>
   cd BA-musicPlayer
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```
   *(Note: `yt-dlp` binary is usually managed by the `youtube-dl-exec` package automatically).*

3. **Database Migration**
   To initialize the SQLite database at `data/schale.sqlite`:
   ```bash
   npm run db:generate
   npm run db:migrate
   ```

4. **Run the Development Server**
   ```bash
   npm run dev
   ```

5. **Open in Browser**
   Access the application at: [http://localhost:3000](http://localhost:3000)

## 🧪 Testing & Build
- Run tests: `npm run test`
- Build for production: `npm run build`

## 🐳 Docker Deployment
To host the application using Docker, follow these steps:
1. **Build the image**
   ```bash
   docker build -t schale-music .
   ```
2. **Run the container**
   ```bash
   docker run -d -p 3000:3000 -v schale_data:/app/data --name schale_app schale-music
   ```
   *Note: The `-v schale_data:/app/data` flag mounts a volume to persist your SQLite database across container restarts.*

## 🧹 Resetting the Database
If you ever want to completely wipe all your local data (playlists, history, liked songs) and start fresh:
1. Stop the application server (press `Ctrl+C` or stop the Docker container).
2. Delete the database files located in the `data/` directory:
   - `schale.sqlite`
   - `schale.sqlite-shm` (if exists)
   - `schale.sqlite-wal` (if exists)
3. Re-run the migration to generate a fresh, empty database:
   ```bash
   npm run db:migrate
   ```

## 📚 Tech Stack
- **Framework:** Next.js 14 (App Router)
- **Language:** TypeScript
- **Database:** better-sqlite3 + Drizzle ORM
- **Styling:** Tailwind CSS + Vanilla CSS (Variables)
- **Animation:** Framer Motion
- **State Management:** Zustand
- **Audio Extraction:** youtube-dl-exec (wrapper for `yt-dlp`)

---
<br>

## 🇮🇩 Versi Bahasa Indonesia

Sebuah aplikasi web music player *open-source* bertema *Blue Archive* (Schale OS). Aplikasi ini berjalan di server lokal, dapat mencari lagu melalui YouTube (tanpa iklan), mengunggah lagu lokal, dan menyimpan daftar putar (playlist), riwayat pemutaran, serta lagu yang disukai di database lokal Anda.

### 🚀 Fitur
- **Pure Audio, No Ads:** Menggunakan `yt-dlp` untuk mengekstrak dan men-stream *direct audio* dari YouTube tanpa iklan.
- **Upload Audio Lokal:** Bisa mengunggah file audio dari komputermu sendiri untuk diputar di dalam aplikasi.
- **Glassmorphism UI:** Antarmuka dengan estetika transparan ala Schale OS yang indah, halus, dan responsif.
- **Dark/Light Mode:** Terintegrasi dengan perubahan mode siang/malam yang halus.
- **Manajemen Lagu Lokal:** Semua data History, Liked, dan Playlist tersimpan di sistem lokal menggunakan SQLite.
- **Desktop-like Layout:** Layout aplikasi bersifat fixed layaknya aplikasi desktop (seperti Spotify), di mana scroll hanya terjadi di dalam daftar lagu dan daftar antrean (queue), memastikan music bar dan sidebar selalu terlihat.

### 💻 Prasyarat Sistem
Pastikan perangkat kamu telah terinstal beberapa program berikut sebelum menjalankan aplikasi:
1. **[Node.js](https://nodejs.org/en)** (disarankan versi 20+ LTS).
2. **[FFmpeg](https://ffmpeg.org/download.html)**: Dibutuhkan oleh `yt-dlp` untuk memproses ekstraksi audio. 
   - *Windows:* Unduh dari [gyan.dev](https://www.gyan.dev/ffmpeg/builds/) dan pastikan *folder* `bin/` sudah kamu tambahkan ke dalam *environment variables* `PATH`.
   - *macOS:* `brew install ffmpeg`
   - *Linux:* `sudo apt install ffmpeg`

### 🛠️ Instalasi & Menjalankan Aplikasi

1. **Buka terminal di direktori proyek ini**
2. **Instal seluruh dependensi**
   ```bash
   npm install
   ```
3. **Migrasi Database**
   Jika file database `data/schale.sqlite` belum terbentuk, kamu bisa memicunya dengan:
   ```bash
   npm run db:generate
   npm run db:migrate
   ```
4. **Jalankan Aplikasi di Mode Development**
   ```bash
   npm run dev
   ```
5. **Buka Browser**: Akses ke [http://localhost:3000](http://localhost:3000)

### 🧪 Testing & Build
- Menjalankan unit test: `npm run test`
- Build ke production: `npm run build`

### 🐳 Docker Deployment (Hosting)
Untuk menjalankan atau hosting aplikasi menggunakan Docker:
1. **Build image-nya**
   ```bash
   docker build -t schale-music .
   ```
2. **Jalankan kontainernya**
   ```bash
   docker run -d -p 3000:3000 -v schale_data:/app/data --name schale_app schale-music
   ```
   *Catatan: Flag `-v schale_data:/app/data` sangat penting agar data database SQLite kamu tidak mereset/hilang setiap kali kontainer di-restart.*

### 🧹 Cara Reset Database
Jika kamu ingin menghapus semua data (playlist, riwayat, dll) dan memulai aplikasi dari keadaan bersih (seperti baru):
1. Matikan aplikasi (tekan `Ctrl+C` di terminal atau matikan kontainer Docker).
2. Buka folder `data/` lalu **hapus** file-file berikut:
   - `schale.sqlite`
   - `schale.sqlite-shm` (jika ada)
   - `schale.sqlite-wal` (jika ada)
3. Jalankan kembali perintah migrasi untuk menciptakan tabel database yang baru dan kosong:
   ```bash
   npm run db:migrate
   ```

---

## 🏗️ Implementation Architecture (Local Audio & Import)

### 1. Local Audio Download (YouTube → local file)
- **Backend**: 
  - `lib/download.ts` – `downloadAudio()` uses `youtube-dl-exec` to download best audio (m4a fallback) into `public/downloads/`.
  - `app/api/download/route.ts` – POST endpoint that:
    1. Accepts `{ videoId, title, artist, thumbnail, duration }`.
    2. Checks if track already downloaded (via `is_downloaded` flag).
    3. If not, calls `downloadAudio()` to fetch and store the file.
    4. Updates track record with `local_path` (relative to `/public`) and sets `is_downloaded: true`.
    5. Returns the updated track.
- **Frontend**:
  - `components/TrackRow.tsx` – Added download button with loading state.
  - Clicking the button calls `/api/download` and shows a toast on success/error.
- **Playback**:
  - `lib/audio/AudioController.tsx` – Updated `useEffect` dependency array to include `currentTrack.local_path` and `currentTrack.is_downloaded`.
  - When `is_downloaded` is true, audio element's `src` is set to `track.local_path` (served from `/public/downloads/`).
  - Falls back to YouTube streaming otherwise.

### 2. Local File Import (Drag‑&‑Drop / File Picker)
- **Backend**:
  - `app/api/upload/route.ts` – POST endpoint (uses `formidable`) that:
    1. Accepts a single audio file (`file` field).
    2. Saves the file to `public/downloads/` with a sanitized filename.
    3. Extracts rudimentary metadata from filename (`"Artist - Title"` pattern).
    4. Generates a pseudo `videoId` (`local-${uuidv4()}`) to avoid collisions.
    5. Upserts a track record with:
       - `local_path: /downloads/<sanitizedFilename>`
       - `is_downloaded: true`
       - `thumbnail: null`
       - `duration: null`
    6. Returns the created/updated track.
- **Frontend**:
  - `components/Sidebar.tsx` – Added "Upload Audio" button that renders a hidden file `<input>` (accepts `audio/*`).
    - On change, calls `/api/upload` via `fetch` with a `FormData` object.
    - Shows a spinning indicator while uploading.
    - Resets the input after completion.
- **Playback**:
  - Imported tracks appear in the library (liked, history, playlists) just like YouTube tracks because they are inserted into the same `tracks` table.
  - The audio controller treats them as downloaded (since `is_downloaded: true`) and plays the local file.
