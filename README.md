# RUDRAKSH. — Creative Developer Portfolio

A responsive dark experimental portfolio starter built with React + Vite, GSAP, ScrollTrigger and Lenis.

## Run locally

1. Install Node.js 22.12+ (or a newer LTS release). The current Vite 8 toolchain requires a modern Node release.
2. Open this folder in VS Code / Antigravity.
3. Open a terminal in the project directory and run:

   ```bash
   npm install
   npm run dev
   ```

4. Open the local URL printed by Vite (usually http://localhost:5173).

To test the production build:

```bash
npm run build
npm run preview
```

## Project structure

```text
rudraksh-portfolio/
├── index.html
├── package.json
├── vite.config.js
├── README.md
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── styles.css
    └── components/
        ├── CustomCursor.jsx
        ├── Preloader.jsx
        └── SectionLabel.jsx
```

## Before publishing — personal details to replace

- In `src/App.jsx`, replace `YOUR_EMAIL@example.com` with your real email address.
- Replace the generic GitHub and LinkedIn profile destinations with your actual profiles.
- Add project screenshots, repository links and live demos when ready. The current project visuals are CSS illustrations, not screenshots.
- Verify every project description, status and achievement before publishing.
- Add a real portrait only if you want one; the design intentionally does not require a profile photo.

## Current implementation

- Responsive layout with six portfolio areas: hero, about, selected work, journey and contact (plus the loading intro).
- Animated preloader and hero reveal.
- GSAP ScrollTrigger reveal animations.
- Lenis smooth scrolling.
- Desktop custom cursor and hover states.
- Mobile navigation menu.
- Reduced-motion support and CSS-based project artwork.

## Next development steps

1. Confirm the content and contact links.
2. Replace CSS project artwork with real screenshots / mockups.
3. Add individual project detail pages or modal case studies.
4. Refine mobile motion and performance.
5. Add SEO/social metadata, favicon and deploy to Vercel.
