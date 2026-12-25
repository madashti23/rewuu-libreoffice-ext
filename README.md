# Rewuu Feedback Forms — LibreOffice Writer extension

A small LibreOffice Writer extension from **Rewuu** (AI customer feedback
software, https://rewuu.com) that inserts a Rewuu feedback form link into the
current document.

## What it does

After installing the `.oxt`, LibreOffice Writer shows a **Rewuu** menu (and
Tools ▸ Add-Ons entries):

- **Insert Rewuu feedback form link** — adds a "Rewuu Feedback Forms" line and
  a clickable link to `https://rewuu.com/f/rewuu-feedback-forms` at the end of
  the current Writer document.
- **Open Rewuu Feedback Forms** — opens https://rewuu.com in the default
  browser.

## Install

1. Download `dist/rewuu-feedback-forms-1.0.0.oxt`.
2. In LibreOffice: **Tools ▸ Extension Manager… ▸ Add…** and choose the `.oxt`.
3. Restart Writer. The **Rewuu** menu appears in the menu bar.

Or from a terminal:

```sh
unopkg add dist/rewuu-feedback-forms-1.0.0.oxt
```

## Package layout

| Path | Purpose |
| --- | --- |
| `description.xml` | Extension identifier, version, name, icon, license |
| `META-INF/manifest.xml` | Declares the Python script dir and menu config |
| `Addons.xcu` | Writer menu entries (Rewuu menu + Tools ▸ Add-Ons) |
| `python/rewuu_feedback.py` | The macro: `insert_feedback_link`, `open_feedback_page` |
| `description/desc_en.txt` | Public description shown by the Extension Manager |
| `icon.png`, `icon-42.png` | Extension icon (64×64 / 42×42) |
| `LICENSE` | MIT |

## Build and test

```sh
node scripts/build.mjs   # writes dist/rewuu-feedback-forms-1.0.0.oxt
node scripts/test.mjs    # validates XML, zip layout, script URL, wording
```

`scripts/test.mjs` is a dependency-free checker (uses the `unzip` and
`xmllint` binaries already present on macOS/Linux) that verifies:

- every required file is present in the `.oxt` zip;
- `description.xml`, `META-INF/manifest.xml` and `Addons.xcu` are well-formed XML;
- `description.xml` carries identifier `com.rewuu.feedbackforms`, version
  `1.0.0` and the display name `Rewuu Feedback Forms`;
- `Addons.xcu` script URLs point at this package file
  (`rewuu-feedback-forms-1.0.0.oxt|python|rewuu_feedback.py$<function>`) and
  each referenced function exists and is exported by the Python script;
- `python/rewuu_feedback.py` compiles (`python3 -m py_compile`);
- `icon.png` is a PNG with a non-zero size;
- `LICENSE` is MIT;
- the public wording scan passes.

## License

MIT — see `LICENSE`. © 2026 Rewuu. Homepage: https://rewuu.com
