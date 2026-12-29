# MUI File

A Material UI file library built with React and Vite, deployed as a static site through GitHub Pages.

**Live site:** https://bgs214.github.io/MUI-File/

## Features

- Import an entire folder, preserving its folder structure.
- Upload individual or multiple files.
- Create folders, rename items, and delete files or folder trees.
- Search across the library, sort by name, size, or modified date.
- Grid and list views, starred items, and recent files.
- Preview images, PDFs, and common text/code formats.
- Download any stored file.

## Local-first storage

Files and folder metadata are stored in IndexedDB in the browser profile on the device where they were imported. The site does not upload file contents to GitHub or a remote server. Your library is not automatically synchronized between browsers or devices.

Use the browser on the same device and profile to see the same library. Download important files or keep another backup: clearing site data, browser storage eviction, or removing the browser profile can remove the local library. Browser storage limits vary by browser and available disk space.

The **Import folder** button uses the browser's directory picker when available. A folder-input fallback is provided for browsers without that API. GitHub Pages is served over HTTPS, which is required by modern browsers for the directory picker.

## Run locally

Requires Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

Create a production build:

```bash
npm run build
npm run preview
```

## GitHub Pages

The workflow in `.github/workflows/deploy.yml` builds the site and publishes the `dist` directory whenever code is pushed to `main`. In the repository settings, set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**.

The Vite base path is configured for this repository at `/MUI-File/`.