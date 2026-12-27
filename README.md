# Nicole Sun — Portfolio & local CMS

React + TypeScript + Vite, with a local Node.js content editor. The public portfolio is a static build; the CMS does not need to run on the public host.

## Open the CMS

```sh
npm install
npm run cms
```

The editor opens at **http://127.0.0.1:5180/cms/**. Keep the terminal running while you edit. You can also run the **Portfolio: CMS** editor task and open that address yourself. To start without automatically opening a browser:

```sh
npm run cms -- --no-open
```

The CMS serves its own portfolio preview, so you do not need a separate `npm run dev` process. It listens only on your computer. If port 5180 is occupied, set `CMS_PORT` to a different unused port before starting.

## Editing and publishing

1. Choose **Work** or **Play**, then select a project or press **+** to create one. Arrow buttons change the grid order.
2. Edit **Project Name, Client, Team, Year, Type, Project description**, thumbnail, and content blocks. Empty optional information fields collapse. Select multiple Type checkboxes as needed; each selected type matches the About filters, and Work cards list all selected types. Year is optional and appears in project details.
3. Add image, text, video, or embed blocks. Each image block is one gallery row: choose **Images per row → 1 image or 2 images** to mix full-width images with equal-width pairs. Edit each image and its crop separately; pairs stack in order on phones. Switching a row back to one image keeps the second image in your draft for reuse. Drag handles or use arrows to reorder entire rows and other blocks. They remain in the right-hand gallery beside the project information. The thumbnail is independent of the gallery. Project description appears in the information column below Type, between dividers above the back button.
4. Preview unsaved edits beside the editor. Desktop/tablet/mobile previews are scaled views of the actual website. **Open saved draft** opens a separate tab showing the last saved version.
5. Choose **Save draft**. Nothing public changes. Unsaved changes trigger a warning if you leave the editor.
6. Check **Include this project in the next publish** for entries you want on the site. New projects start hidden.
7. Choose **Publish saved changes**, review the confirmation, then confirm. Publishing applies all saved site edits and included projects together. Hidden projects stay private. Deleting a project takes effect publicly on the next publish.
8. Build and deploy separately to update the live website:

```sh
npm run build
npm run preview
```

For GitHub Pages, select **Settings → Pages → Build and deployment → Source → GitHub Actions**. Push the site changes, published content, and referenced public media to `main`. The Pages workflow builds with the site’s URL prefix and deploys `dist/`. Each published project and the Lab page have their own HTML entry point for direct links and refreshes.

**Site content** edits the name, expanded header name, biography, email, social links, navigation labels. Empty social URLs remain text labels. Every page has live footer clocks: New York time (including daylight saving) “for me” and the visitor’s browser timezone “for you”, both in hours and minutes with AM/PM. The clocks update automatically and do not request location access.

## Media and local storage

- Upload PNG, JPEG, GIF, WebP, AVIF, MP4, or WebM files, up to 100 MB each. A file selector lets you reuse previous uploads.
- Work projects can have an optional Hover media (image or MP4/WebM video), uploaded or selected in the CMS with independent crop focus. It instantly replaces the primary thumbnail on mouse hover or keyboard focus; hover videos autoplay muted and loop only while active. Touch screens keep the primary thumbnail; Play cards stay unchanged.
- Grid thumbnails accept images or MP4/WebM videos. Video thumbnails play muted and loop while visible, pause offscreen, and respect reduced-motion preferences. In each gallery video block, choose **Videos per row → 1 video or 2 videos** for a full-width video or an equal-width pair. Pairs stack on phones, and switching back to one keeps the second video in your draft. Gallery videos autoplay muted and loop while visible, retain independent playback controls, and respect reduced-motion preferences.
- Gallery photos can keep original proportions, use Hero/Wide presets, or use a custom crop height. Drag the bottom edge of each photo’s CMS preview to resize its crop; the gallery width stays fixed and the proportions scale with screen width. Alternative text is editable. Drag the crop preview to reposition image/video thumbnail and Hero/Wide crops, or focus it and use arrow keys (Shift for larger steps). Center resets the crop. Original proportions resets the custom height and displays the full image. On desktop/tablet, the gallery scrolls independently beside project information; continued scrolling at its end reaches the full-width footer. Mobile uses normal page scrolling.
- Embed blocks accept HTTPS website URLs and YouTube or Vimeo video links. Website embeds include an **Open website** link for pages that restrict framing.
- Drafts, original uploads, and automatic pre-save/pre-publish backups are stored under `.cms/`. **Back up that folder** if you want to keep unpublished work; it is intentionally ignored by Git and excluded from production builds.
- [content/published.json](./content/published.json) holds the published snapshot. Publishing copies only referenced media for included projects into `public/media/`. Removed media stays in the local upload library but is removed from the public media folder.
- Commit published content and public media along with your site changes. Large video collections may eventually need separate media hosting.
- The CMS rejects stale saves from a second tab; reload that editor to get the latest draft. Copy any edits you want to retain before reloading.

## Code structure

- [cms/main.tsx](./cms/main.tsx): editor UI and side-by-side preview.
- [cms/server.mjs](./cms/server.mjs): local HTTP API, upload serving, and Vite preview integration.
- [cms/store.mjs](./cms/store.mjs): validation, atomic saves, revision checks, backups, and publishing.
- [src/data/projects.ts](./src/data/projects.ts): shared content types, categories, and project paths.
- [src/data/ContentContext.tsx](./src/data/ContentContext.tsx): published content and development-only draft previews.
- [src/App.tsx](./src/App.tsx): page selection and project detail layout.
- [src/components/](./src/components/): shared header, About panel, footer, cards, image slots, and Play grid.
- [src/styles.css](./src/styles.css): portfolio layout and typography. [cms/styles.css](./cms/styles.css) styles only the editor.

The initial published snapshot retains the existing nine Work and 25 Play placeholders. They are classified as Publication to match their yearbook content. Replace them through the editor.

## Development and checks

```sh
npm run dev        # portfolio only: http://127.0.0.1:5173
npm run build      # type-check editor + portfolio; build portfolio only
npm test           # portfolio browser regression checks
npm run test:cms   # storage/API and editor browser checks using temporary content
```

If Chromium is not installed for Playwright, run `npm exec playwright install chromium`. Tests use disposable content directories and do not edit your drafts or published projects. Screenshots go into the ignored `test-results/` directory.

## About behavior

Hover over the name to preview About. Hovering the panel keeps it open. Click the name to pin it; click again or press Escape to close it. A second click suppresses reopening until the pointer leaves and re-enters. Pinning persists across page navigation in the same tab.

Type filters apply to the current collection; from a detail page they return to that collection filtered by Type. Click the selected type again, or **Show all**, to clear it. Desktop/tablet content slides aside, with reduced-motion support. Mobile art direction is still provisional.
