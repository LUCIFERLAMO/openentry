# OpenEntry

Chrome extension built for the GitAgent Hackathon 2026. Generate a contributor roadmap for a public GitHub repository with up to 300 files.

1. Download or clone this repository. Open `chrome://extensions` and enable Developer mode.
2. Choose **Load unpacked** and select `openentry-extension/`.
3. Visit a public GitHub repository, hover over **OE** and click **Scan**.
4. Open the downloaded HTML file. Use Print → Save as PDF if needed.

The default guide uses the GitHub API without a token. It reads the default branch and lists actual project instructions, source and test paths when available. Suggestions are starting points, not confirmed bugs. Hover over the error indicator for details if a request fails. GitHub rate limits apply.

## Optional Groq analysis

Copy `config.example.js` to `config.js` inside the extension directory, add your own Groq key and reload the extension. Keep this file private. With the key configured, scans send the public file list, repository metadata and excerpts from up to eight source files to Groq. The extension checks quoted evidence against those excerpts and falls back to the file-based guide if analysis fails or returns no matching evidence. Review suggestions manually.

## Tests

Run `node --test roadmap.test.js` with Node 20+ from the project root. The tests simulate GitHub, Groq and Chrome downloads without using credentials.
