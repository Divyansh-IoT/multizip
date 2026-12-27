# Security and privacy

MultiZIP 0.2 is an unsigned Windows preview. Use the [release page](https://github.com/Divyansh-IoT/multizip/releases) to get the executable and matching SHA-256 file. A matching hash confirms that your copy matches the published file. It does not identify the publisher or establish that a file is safe to run.

## Handling archives

- MultiZIP processes archive contents locally. Its theme preference is stored on the device.
- Text previews use plain text and do not render embedded HTML. Extracted files are never opened automatically.
- Extraction checks the selected entries before asking for a destination. The Windows writer creates a fresh subfolder, rejects unsafe path components and refuses to overwrite existing files.
- CRC-32 checks can reveal accidental corruption. They do not detect malware or authenticate archive contents. Scan unfamiliar files before opening them.

See [format and resource limits](FORMATS.md) for supported inputs.

## Reporting a problem

For a suspected vulnerability, use the repository's **Security** tab to check for private reporting. If unavailable, open a public issue requesting a private contact channel without sharing exploit details. Do not post private archives, passwords, sensitive paths or personal data.
