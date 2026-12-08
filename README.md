# Aswin Panengal — Portfolio Reel

This standalone Next.js portfolio is the recording surface for the reel.

## Local preview

With Node.js 20.9 or newer:

```powershell
npm.cmd ci
npm.cmd run dev -- --port 3127
```

Open [http://127.0.0.1:3127](http://127.0.0.1:3127). On macOS or Linux, use `npm` in place of `npm.cmd`.

## Editing the portfolio

- [app/page.tsx](app/page.tsx) lays out the page. [content/portfolio.ts](content/portfolio.ts) holds the projects, experience, and contact details.
- [components/hero-yoyo.tsx](components/hero-yoyo.tsx) handles the draggable yo-yo. [components/falling-character.tsx](components/falling-character.tsx) follows scroll positions and hands off to the footer landing. [components/fall-artwork.ts](components/fall-artwork.ts) lists the sprites and blends them on the canvas.
- [components/project-postcards.tsx](components/project-postcards.tsx) handles the Work cards and their detail views. The Drift 68 cover comes from the [project repository](https://github.com/aswin-panengal/drift-68/blob/main/public/drift-cover.webp).
- [components/experience-path.ts](components/experience-path.ts) defines the Experience flight path. [components/experience-flight.ts](components/experience-flight.ts) moves the plane and reveals the skills as it passes each stop.

## Preview hosting and search indexing

Record locally or use a separate Vercel project such as `aswin-portfolio-reel` on its preview URL. Vercel serves `aswinpanengal.me` and `www.aswinpanengal.me` from the original `aswin-portfolio` project.

The reel sets `noindex, nofollow` in the HTML metadata in [app/layout.tsx](app/layout.tsx) and the `X-Robots-Tag` response header in [next.config.ts](next.config.ts). The header also covers public assets. Search crawlers need to be able to fetch the page to read these directives. [Google Search Central](https://developers.google.com/search/docs/crawling-indexing/block-indexing)

## Checks

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run build
```
