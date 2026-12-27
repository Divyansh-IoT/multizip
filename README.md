<div align="center">

# MultiZIP

**Extract. Organize. Optimize.**

A local ZIP manager for Windows x64. Find a file inside an archive, preview its contents, and extract just what you need.

[![Windows build](https://github.com/Divyansh-IoT/multizip/actions/workflows/windows.yml/badge.svg?branch=main)](https://github.com/Divyansh-IoT/multizip/actions/workflows/windows.yml)
[![Preview v0.2.0-dev.3](https://img.shields.io/badge/preview-v0.2.0--dev.3-2563eb)](https://github.com/Divyansh-IoT/multizip/releases/tag/v0.2.0-dev.3)
[![Windows x64](https://img.shields.io/badge/Windows-x64-0078D4)](#get-started)

**[Download MultiZIP.exe](https://github.com/Divyansh-IoT/multizip/releases/download/v0.2.0-dev.3/MultiZIP.exe)** &nbsp; · &nbsp; [Release notes](https://github.com/Divyansh-IoT/multizip/releases/tag/v0.2.0-dev.3) &nbsp; · &nbsp; [Shortcuts](#keyboard-shortcuts) &nbsp; · &nbsp; [Build from source](#build-from-source)

</div>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/multizip-dark.png">
  <img alt="MultiZIP browsing a sample ZIP with folders, a selected text file, packed sizes and CRC-32 values" src="docs/images/multizip-light.png" width="100%">
</picture>

## Get started

Download the **[Windows x64 executable](https://github.com/Divyansh-IoT/multizip/releases/download/v0.2.0-dev.3/MultiZIP.exe)** (10.1 MB). The desktop app uses [Microsoft Edge WebView2](https://developer.microsoft.com/microsoft-edge/webview2/). You don't need Node.js or Rust to run it.

> [!IMPORTANT]
> This preview is unsigned. Windows may display a publisher warning. Check the [SHA-256 checksum](https://github.com/Divyansh-IoT/multizip/releases/download/v0.2.0-dev.3/MultiZIP.exe.sha256) before running the file.

<details>
<summary>Verify the download in PowerShell</summary>

Run this command in the folder containing the download.

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath .\MultiZIP.exe
```

The hash for `v0.2.0-dev.3` should match `A0DEF5661199CD82442F1F8E4C7FE5922D205C40E2E6636C83EC26CBF5A9B4B4`.

</details>

## Work with ZIP files

- **Find and preview** — Open a ZIP, search across folders and double-click a supported text file to read it without writing it to disk.
- **Extract a selection** — Select files or folders, choose **Extract To**, then pick a destination. MultiZIP creates a new subfolder and keeps the original ZIP.
- **Test an archive** — Choose **Test** to check sizes and CRC-32 values. These checks can detect corruption. They cannot detect malware.
- **Create a ZIP** — Click **Add**, choose files and save under a new name. MultiZIP can use Deflate when it reduces file size.

> [!TIP]
> With nothing selected, **Test** and **Extract To** process the whole archive, even when a search filter is active. Select the results first to limit the operation.

## Keyboard shortcuts

| Action | Shortcut |
| --- | --- |
| Open a ZIP | `Ctrl+O` |
| Create a ZIP from files | `Ctrl+N` |
| Search all paths | `Ctrl+F` |
| Select all listed entries | `Ctrl+A` |
| Open folder or preview text | `Enter` |
| Go up one folder or clear a search | `Backspace` |
| Test integrity | `Alt+T` |
| Extract to a new folder | `Alt+E` |

## Format support

MultiZIP reads classic ZIP archives with Store or Deflate compression. Encrypted entries, split archives, ZIP64, RAR and 7z are unsupported.

| Operation | Limits |
| --- | --- |
| Browse | 10,000 entries and a 4 MiB central directory |
| Preview | UTF-8 text up to 64 KiB |
| Test or extract | 32 MiB per file and 128 MiB total uncompressed |
| Create | 500 files and 32 MiB total input |

See [format details](FORMATS.md) and [security considerations](SECURITY.md).

## Packages

The [Windows x64 package](packaging/windows/README.md) on [GitHub Packages](https://github.com/Divyansh-IoT/multizip/pkgs/npm/multizip-win32-x64) contains the same executable, a checksum and an npm launcher. Registry access requires authentication and package permissions. For a standalone download, use [Releases](https://github.com/Divyansh-IoT/multizip/releases).

## Build from source

MultiZIP uses Tauri 2, Rust, React 19 and TypeScript. On Windows, install Node.js 22.12+, Rust with the MSVC toolchain, Visual Studio C++ Build Tools, the Windows SDK and WebView2.

```powershell
git clone https://github.com/Divyansh-IoT/multizip.git
cd multizip
npm install
npm run check
npm run tauri dev
```

See the [development guide](DEVELOPMENT.md) for release builds and tests. To report a bug, [open an issue](https://github.com/Divyansh-IoT/multizip/issues/new) with the app version, Windows version and steps to reproduce it. Please omit personal paths and private archives.
