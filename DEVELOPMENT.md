# Building MultiZIP on Windows

Use Windows x64 with Node.js 22.12 or later, npm, stable Rust for x86_64-pc-windows-msvc, Visual Studio C++ Build Tools, the Windows SDK and WebView2.

## Local development

From the repository root, install dependencies and run the development window.

```powershell
npm install
npm run tauri dev
```

For a production build, run each command after the preceding step succeeds.

```powershell
npm run check
npm run tauri -- build --no-bundle
```

The unsigned binary is written to `src-tauri/target/release/multizip.exe`. The build does not create an installer. Dependency versions may change between fresh installations.

## Tests

`npm run check` builds the frontend, runs Vitest and checks and tests Rust. The [Windows workflow](.github/workflows/windows.yml) also checks the release binary's PE headers and records its SHA-256 digest.

For a manual check, create a ZIP with a small text file, preview it, select it and extract it to an empty destination. Compare the output with the original. Repeat after changing the theme and restarting the app. Confirm cancellation leaves the original archive untouched.

## Screenshots and distribution

The [project page workflow](.github/workflows/project-page.yml) captures the web interface in Chrome using a generated sample ZIP. It also supports publishing the pinned [Windows package](packaging/windows/README.md). A desktop release and a registry package are separate publications.
