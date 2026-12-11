# Aswin Panengal Portfolio Reel

A one-page Next.js portfolio with a scroll-driven character, project postcards, an experience flight path, and a footer mini-game.

## Run locally

Use Node.js 20.9 or later.

```sh
npm ci
npm run dev -- --port 3127
```

Open [http://127.0.0.1:3127](http://127.0.0.1:3127).

## Repository layout

| Path | Responsibility |
| --- | --- |
| [app/](app/) | Next.js routing, page composition, metadata, and the site icon |
| [app/styles/](app/styles/) | Global styles and the shared sky, project, experience, and descent layers |
| [components/hero/](components/hero/) | Portrait, draggable yo-yo, and a two-stage title reveal |
| [components/about/](components/about/) | About copy, GSAP text animation, and code illustrations |
| [components/work/](components/work/) | Project cards and keyboard-accessible detail dialogs |
| [components/experience/](components/experience/) | Route geometry, plane animation, and skill stops |
| [components/descent/](components/descent/) | Scroll measurement, trajectory, and canvas artwork |
| [components/contact/](components/contact/) | Contact footer, landing markup, back-to-top link, and Dino runner |
| [components/shared/](components/shared/) | Shared icons, headings, text reveals, and yo-yo artwork |
| [content/portfolio.ts](content/portfolio.ts) | Profile, projects, and experience entries |
| [public/](public/) | Images, self-hosted fonts, and font licenses |

The descent reads section positions from `#about`, `#work`, `#experience`, and `#contact`. When changing the experience entries, keep them aligned with the waypoints in [experience-path.ts](components/experience/experience-path.ts). The Drift 68 cover comes from its [project repository](https://github.com/aswin-panengal/drift-68/blob/main/public/drift-cover.webp).

## Production checks

```sh
npm run lint
npm run typecheck
npm run build
npm start -- --hostname 127.0.0.1 --port 3127
```

The default production start command listens on all interfaces for Node.js hosting. It also runs on Vercel using the Next.js preset with no application environment variables. On Windows, use `npm.cmd` if PowerShell blocks the `npm.ps1` shim.

The reel?s [Vercel project](https://sky-portfolio-six.vercel.app/) is separate from the original portfolio at `aswinpanengal.me`. The reel sends `noindex, nofollow` in HTML metadata and HTTP headers, including for static assets. The legacy `/portfolio` path redirects to `/`.
