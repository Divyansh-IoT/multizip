# MultiZIP · ZIP creation update

This revision adds a local ZIP writer and a React Compressor view. Store mode and optional raw Deflate use up to 500 names and 32 MiB total input. Files are rechecked before requesting a browser download. No automatic overwrite or deletion. Raw Deflate, WebView downloads, React integration and the Windows build need testing. See src/write.test.mjs. No lockfile is bundled. Run npm install, npm run check and npm run tauri build -- --no-bundle.

# Preview update

Preview accepts stored text only, uses React text nodes and blocks controls and directional overrides. CRC-32 detects accidental corruption and does not authenticate content. No scan or disk writes.

