# WinterOS

A browser-based desktop environment built with HTML, CSS, and vanilla JavaScript. No backend or login system—everything runs locally on the client.

## How to Run
Serve the folder over a local HTTP server (for example VS Code Live Server at `127.0.0.1:5500`) and open `index.html`. Opening directly via `file://` can trip up `localStorage` persistence or camera permissions.

## What's Inside
- **Desktop & windows:** Draggable `.window` panels, taskbar clock, Winter and Midnight themes
- **Utilities:** Notes, Terminal (with a virtual FS), Calculator, To-Do list, Weather, MP3 player, and a separate `youtube.html` page
- **Media:** Camera capture, Gallery, and an Image Editor with presets, sliders, rotate/flip, and export
- **Clock:** Digital clock window showing live time, date, and a 12h/24h toggle

## Storage
- `localStorage` holds notes, to-do items, virtual FS data, and UI state
- IndexedDB stores saved gallery photos (`winteros_gallery_db`)
- Clearing browser site data removes saved state

## Scope Cuts & Known Issues
- Left the unified Files explorer and global maximize/restore out of this build to avoid burning out before finishing
- `#win-clock` works, but its window box/background still needs CSS to match the rest of the theme
- Some storage keys and title-bar layouts are slightly inconsistent across older apps

## Next
Parking WinterOS here to focus on a single-user Python Study Suite (syllabus tracker, daily schedule, Pomodoro timer, SQLite).
