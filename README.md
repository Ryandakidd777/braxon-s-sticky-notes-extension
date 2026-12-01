# Braxon's Sticky Notes
A simple sticky-notes extension for your browser — quick notes right in your toolbar, no tabs, no accounts, no cloud.

<img src="/Images/StickyNotesExtensionIcon@500x.png" width="160" alt="icon" />

## Installing & Updating
[Tutorial page](https://braxonsstuff.com/Stuff/Braxons-Sticky-Notes/)

Or see the [tutorial video](https://youtu.be/29OVzBCaYMg) for a walkthrough & showcase

**Installing**

1. Download the version of your choice (Latest is suggested)
2. Unzip the file to a folder you'll keep around. Your browser loads the extension directly from this folder, so don't delete or move it after installing.
3. Open your browser's extensions page
4. Turn on Developer mode using the toggle in the top-right corner of the page.
5. Click the Load unpacked button.
6. Select the folder you unzipped in step 2 (will contain the source code).

**Updating**

1. Install the version you're updating to.
2. Move the folder to the place the original version's folder was. (replace the old folder)
3. Reload extension in the extensions page

## Features
- **Multiple notes** — switch with the dropdown, add new ones with `+`
- **Bold / italic formatting** — wrap text in `<b>` or `<i>` tags
- **Two themes** — Classic (yellow legal-pad) or Modern (minimal)
- **Delete confirmation** — optional prompt before clearing a note
- **Export / Import** — back up or restore notes as a JSON file
- **Local storage** — everything stays on your machine

Works in most Chromium-based browsers (Chrome, Edge, Brave, etc).

- Click the icon, start typing — it saves as you go
- Click away to preview formatting, click again to edit
- Switch notes with the dropdown, or add one with `+`
- Gear icon opens **Settings** — rich text, delete confirmation, theme, export/import

## Project structure
```
├── manifest.json   # extension config
├── popup.html      # popup UI
├── popup.css       # styling / themes
├── popup.js        # all the logic
└── icon.png        # extension icon
```

## Built with
HTML, CSS, JS
---
# Update Logs

**Version 1.1.0**
- Fix sorting (example of this case, Note #10 would be directly under Note #1)
- Add naming notes
- Added version numbering in settings page
- Pushed note limit text down to prevent overlapping on Delete button
- Notes no longer require text in order to create a new note

**Version 1.0.0**
- Initial release

---
Made by Braxon — [braxonsstuff.com](https://braxonsstuff.com)
