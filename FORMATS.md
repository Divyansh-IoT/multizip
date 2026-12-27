# ZIP support in MultiZIP 0.2

MultiZIP reads the central directory of single-volume classic ZIP archives. Listing an entry does not mean its contents can be decoded.

| Feature | Supported behavior |
| --- | --- |
| Listing | Up to 10,000 entries, a central directory up to 4 MiB and entry names up to 1,024 bytes |
| Names | ASCII or explicitly flagged UTF-8. Some legacy ZIP encodings cannot be listed. |
| Test and extraction | Store (0) and Deflate (8). Packed and uncompressed sizes must each fit within 32 MiB per file. Total uncompressed output is limited to 128 MiB per operation. |
| Text preview | UTF-8 TXT, MD, LOG, CSV, JSON and INI up to 64 KiB. Control characters may block preview. |
| Creation | Up to 500 files and 32 MiB combined input. With compression enabled, MultiZIP uses Deflate only when it reduces the stored size. |

## Selection and output

Select a folder to include all nested files. Without a selection, Test and Extract To operate on every regular file, including files outside the current folder or search results. Empty directories are omitted. Choose a smaller selection if the operation exceeds the total size limit.

The extractor checks local headers, paths, sizes and CRC-32 values. Duplicate paths, Windows device names, traversal components and unsupported entries can stop an operation. MultiZIP writes regular files under a new subfolder in the chosen destination. It does not restore permissions, timestamps or symbolic links.

## Unsupported

ZIP64, split archives, encrypted content, RAR, 7z, repair and in-place updates are unsupported. The app does not scan for malware.
