# Sky Portfolio

I’m Aswin Panengal, a software developer working in full-stack development and applied AI. I built Sky Portfolio as a one-page site where an illustrated character plays with a draggable yo-yo, then falls through the page as you scroll. Along the way, you can open project postcards, follow a flight path through my experience, and play a little Dino runner in the footer.

**[View the live demo on Vercel](https://sky-portfolio-six.vercel.app/)**

Find me on [my main portfolio](https://www.aswinpanengal.me/), [GitHub](https://github.com/aswin-panengal), or [LinkedIn](https://www.linkedin.com/in/aswinpanengal/). You can also [email me](mailto:aswinpanengal@gmail.com).

The site uses Next.js, React, TypeScript, CSS, and GSAP. It runs without a database or environment variables.

## Run it locally

You’ll need Git, Node.js 20.9 or later, and npm.

```sh
git clone https://github.com/aswin-panengal/sky-portfolio.git
cd sky-portfolio
npm ci
npm run dev
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000). If PowerShell blocks `npm` on Windows, use `npm.cmd` in its place.

## Make it your own

Fork the repository on GitHub and use your fork’s URL in the clone command above. Start with your content, then adjust the artwork and layout as needed.

1. **Update your details and work.** Edit [`content/portfolio.ts`](content/portfolio.ts) to change your name, email, social links, projects, and experience. Put your project screenshots in [`public/images/projects/`](public/images/projects/) and update each image’s path, alt text, and dimensions.
2. **Personalize the introduction.** Change the displayed name and screen reader text in [`hero-title.tsx`](components/hero/hero-title.tsx), your role in [`hero-section.tsx`](components/hero/hero-section.tsx), and your bio in [`about-section.tsx`](components/about/about-section.tsx). Update the browser tab title in [`app/layout.tsx`](app/layout.tsx) and the favicon in [`app/icon.svg`](app/icon.svg).
3. **Swap in your artwork.** Add your own images to [`public/images/`](public/images/). The seated portrait is configured in [`content/portfolio.ts`](content/portfolio.ts), the empty chair in [`hero-character.tsx`](components/hero/hero-character.tsx), and the falling poses in [`fall-artwork.ts`](components/descent/fall-artwork.ts). If you change the poses or silhouette, adjust the head and hand positions and the seated cutout so the yo-yo and the transition line up.
4. **Adjust the design and motion.** The page is assembled in [`app/page.tsx`](app/page.tsx) and styled in [`app/styles/`](app/styles/). The flight path has three stops. If you change the number of experience entries, update the waypoints and curves in [`experience-path.ts`](components/experience/experience-path.ts). The falling character uses the `#about`, `#work`, `#experience`, and `#contact` section IDs to time its descent.

## Deploy your version to Vercel

Run these checks from your project folder before deploying.

```sh
npm run lint
npm run typecheck
npm run build
```

Push your changes to GitHub, import your fork into Vercel, and deploy with the Next.js preset. The repository root is the project root. [Vercel’s dashboard guide](https://vercel.com/docs/getting-started-with-vercel#deploy-from-the-dashboard)

The demo uses `noindex, nofollow`. If you want search engines to index your version, update the robots metadata in [`app/layout.tsx`](app/layout.tsx) and the `X-Robots-Tag` header in [`next.config.ts`](next.config.ts).
