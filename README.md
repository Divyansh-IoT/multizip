# MultiZIP 0.2
Extract. Organize. Optimize.

A Windows x64 archive manager for classic ZIP files. Open a ZIP (Ctrl+O), browse folders, select files with Ctrl or Shift, search paths (Ctrl+F), test CRCs (Alt+T) and extract to a new directory (Alt+E). With no selection, Test and Extract To process the entire ZIP. Add (Ctrl+N) creates a new archive. Double-click text files to preview them. No extracted program is launched.

## Limits
Stored and Deflate data. 10,000 directory entries, 4 MiB central directory, 32 MiB per file and 128 MiB total uncompressed per operation. Empty folders are omitted. ZIP creation supports 500 files and 32 MiB total. No encryption, RAR, ZIP64, recovery or antivirus scanning. Checksum verification does not establish file safety.

## Development
Node 22.12+, Rust stable MSVC, Visual Studio C++ tools, Windows SDK and WebView2. Run npm install, npm run check, then npm run tauri dev. Build the executable with npm run tauri -- build --no-bundle.