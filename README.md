# DBCViz Browser Extension — Offline CAN & CAN-FD `.dbc` File Viewer (Manifest V3)

> **TL;DR:** Zero-permission, 100% offline Manifest V3 browser extension for Chrome, Edge, Brave, and Firefox that opens `.dbc` files locally in browser RAM—with a 64-bit Motorola/Intel signal bit-matrix, German→English automotive signal glossary, side-by-side structural DBC diff, ASC log oscilloscope plotter, and C99/Python/Rust code generator. Companion web workbench: **[dbcviz.com](https://dbcviz.com/)**.

## Key Capabilities

- **Zero Permissions (`"permissions": []`)**: Never requests access to your browsing history, tabs, cookies, or external servers.
- **100% Offline Execution**: Works in air-gapped automotive HIL labs and on macOS/Windows/Linux without Windows `.exe` installer approvals.
- **4 Built-in Local Tools**:
  1. **64-Bit DBC Viewer & Bit-Overlap Detector** + **100+ DE→EN Automotive Glossary**
  2. **Side-by-Side Structural DBC Compare** (flags `BREAKING` wire shifts)
  3. **CAN Bus `.asc` Hex Log Waveform Plotter** (multi-channel HTML5 Canvas oscilloscope)
  4. **DBC to C99 (`stdint.h`), Python, Rust (`no_std`), and JSON Codegen**

## Install Unpacked Locally (30 Seconds)

1. Download or clone this repository (or grab the prebuilt `dbcviz-extension-v1.0.0.zip` from [Releases](https://github.com/open-compliance-labs/dbcviz-browser-extension/releases)).
2. Open `chrome://extensions` or `edge://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and select this repository folder.
4. Click the **DBCViz** toolbar icon to launch the offline workbench anytime—even with Wi-Fi turned off.

## Companion Projects

- **Online Browser-Local Workbench**: [dbcviz.com](https://dbcviz.com/)
- **GitHub Actions Structural DBC Diff Gate (MIT)**: [open-compliance-labs/dbc-diff-action](https://github.com/open-compliance-labs/dbc-diff-action)
- **MIT Sample `.dbc` & `.asc` Test Fixtures**: [open-compliance-labs/sample-dbc-files](https://github.com/open-compliance-labs/sample-dbc-files)

## License

MIT License.
