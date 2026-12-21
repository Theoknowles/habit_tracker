# Daymark

Daymark is a small, installable habit tracker for recording gym visits, workout minutes, reading time, and pages read. It runs as a static site, works offline after its first load, and stores check-ins in the browser on the device.

## Run it locally

From this folder, start any local static web server and open the address it prints. For example, with Python installed:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Free hosting with GitHub Pages

1. Create a GitHub repository and add these files.
2. In the repository, open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, select `main` and `/ (root)`, and save.
4. Open the published HTTPS address on your phone. In Safari, use **Share → Add to Home Screen**; in Chrome, use **Add to Home screen**.

GitHub Pages is free for public repositories. Daymark does not need a server or account to run.

## Your data

Check-ins stay in this browser on this device; they do not automatically sync between your phone and computer. Use the download button in the header to export a JSON backup, and the upload button to restore one. Keep backups somewhere safe.
