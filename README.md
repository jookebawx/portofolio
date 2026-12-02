# Samuel Sanjaya — portfolio

Personal site of Samuel Sanjaya, PhD student at the University of Tsukuba researching NFT verification and copymint source identification.

**Live site:** https://jookebawx.github.io/portofolio/

## What's on it

- Separate pages for research, the demo, publications and talks (with links to the peer-reviewed papers), and about/CV
- An interactive demo of the Gate stage from "Preliminary Study of Source NFT Identification for Copyminted Images" (CSS 2026): manipulate an image and watch four perceptual hashes (pHash, aHash, HSV hash, sHash) respond. It runs entirely in the browser; no image is uploaded.
- English and Japanese versions
- A downloadable CV, with contact links on every page

## Built with

React, TypeScript and Vite, deployed to GitHub Pages by GitHub Actions. The demo's hash functions are a port of the Python ImageHash library and are tested bit for bit against it. No analytics or trackers.

## Run locally

```bash
npm install
npm run dev
```

Checks: `npm run lint`, `npm test`, `npm run build`, `npm run test:browser`.
