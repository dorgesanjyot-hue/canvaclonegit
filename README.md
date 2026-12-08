# CanvaClone — Multi-Page Online Design Website

A Canva-inspired web application built with React, React Router (`HashRouter`), and Fabric.js.

## Open Directly in Browser (No Server Needed)
Simply double-click **`index.html`** in `C:\Users\Sanskruti\Desktop\CANVA` to open the full website directly in Chrome, Edge, or Firefox.

## Pages Included
- **Home Page (`#/`):** Hero showcase, canvas size presets, starter templates, and feature highlights.
- **Login Page (`#/login`):** Email/password authentication + 1-click Demo Login (`demo@canvaclone.com` / `password123`).
- **Sign Up Page (`#/signup`):** Account registration saved in browser `localStorage`.
- **Dashboard (`#/dashboard`):** Create new designs by preset size, open templates, or manage saved designs.
- **Canvas Editor (`#/editor`):** Full drag-and-drop Fabric.js editor with text, shapes, image uploads, background colors, undo/redo, zoom, save to dashboard, and PNG export.

## Development / Rebuilding
If you edit files inside `src/`, rebuild `dist/app.js` and `dist/app.css` with:

```bat
npm.cmd run build
```
