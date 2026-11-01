# Nicole Sun — Portfolio

React + TypeScript + Vite, with plain CSS. The repository was empty when implementation began.

## Run

```sh
npm install
npm run dev
```

Open http://127.0.0.1:5173. The editor also has a **Portfolio: dev** task.

```sh
npm run build
npm exec playwright install chromium
npm test
```

The browser checks cover the 1440px layout geometry, shared navigation, project links, responsive overflow at 768–1920px, and About interactions (hover, pinning across pages, keyboard dismissal, touch, and reduced motion). Screenshots are generated in the ignored `test-results/` directory.

## Design and content

- [Homepage reference](https://www.figma.com/design/K62Ikcu7l63D1X9tbLjT4B/Untitled?node-id=37-56)
- [Project reference](https://www.figma.com/design/K62Ikcu7l63D1X9tbLjT4B/Untitled?node-id=40-768)
- [Project content](./src/data/projects.ts) supplies nine placeholder entries matching Figma. Change `thumbnail` from `null` to `{ src, alt }` to render an image. Optional `srcSet` and `objectPosition` support responsive images and crop control. The CMS itself is deferred.
- [Shared components](./src/components/) include the header, footer, project cards, and image slot.
- [Styles](./src/styles.css) contain the design tokens and layout. The empty fourth homepage grid row is preserved as space before the footer.

Every page uses the project-style header, rendered once in the shared app layout. All text uses ABC Areal Semi Mono Regular, self-hosted from [the Regular webfont](./public/fonts/ABCArealSemiMono-Regular.woff2) and registered once with `@font-face` in the shared stylesheet.

## About panel

Hover over **Nicole Sun** to preview About; the panel stays open while the pointer is over the name or panel. Click the name to pin it. Click again or press Escape to close it. A second click keeps the panel closed until a fresh hover; keyboard focus and Enter/Space also work. **Work** remains the homepage link.

[AboutPanel](./src/components/AboutPanel.tsx) owns the biography and placeholder categories. [useAboutPanel](./src/hooks/useAboutPanel.ts) owns interaction state and saves only the pinned state in session storage, preserving it through navigation and reload in the same tab. [App](./src/App.tsx) applies the shared content offset, while the stylesheet adapts the homepage grid and project layout. The fixed panel layers above navigation, with the stationary name button above the panel.

Desktop/tablet content slides aside over 200ms; reduced-motion preferences disable the animation. At narrow tablet widths the gallery uses fewer columns and project credits stack above images. The provisional small-screen fallback uses a full-width overlay; mobile art direction remains deferred.

The biography and email follow Figma. Social profile names, filters, and the ASCII area remain placeholders until URLs, categories, and artwork are provided.

## Decisions awaiting design input

- Provisional tablet layout: two columns below 1100px, proportional images, 40px side margins. A minimal single column below 700px prevents overflow; mobile art direction is deferred.
- Play, Web Portal, Metadata, and Background Color Slider remain text labels until their destinations and behavior are specified.
- Project cards open the supplied detail layout. The repeated yearbook content, mixed 2025/2027 dates, and role placeholder are preserved from the reference.

For deployment, configure the host to serve `index.html` for `/work/*` so directly opened project URLs work.
