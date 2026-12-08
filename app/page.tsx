import { CodeSketches } from "../components/code-sketches";
import { ExperienceRoute } from "../components/experience-route";
import { FallingCharacter } from "../components/falling-character";
import { HeroCharacter } from "../components/hero-character";
import { Icon } from "../components/icon";
import { ProjectPostcards } from "../components/project-postcards";
import { AboutStatement } from "../components/about-statement";
import { TextReveals } from "../components/text-reveals";
import { profile, projects } from "../content/portfolio";

export default function Home() {
  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="site-header">
        <nav className="site-nav" aria-label="Main navigation">
          <a className="nav-home" href="#top" aria-label={`${profile.name}, back to top`}><Icon name="code" /></a>
          <a href="#about">About</a>
          <a href="#work">Work</a>
          <a href="#contact">Contact</a>
        </nav>
      </header>

      <main id="main">
        <div className="hero-shell" id="top">
          <section className="hero wrap" aria-labelledby="hero-title">
            <h1 id="hero-title" data-text-reveal="replay">
              <span className="hero-name" aria-hidden="true">
                {[..."ASWIN"].map((letter) => <span key={letter}>{letter}</span>)}
              </span>
              <span className="sr-only">ASWIN Panengal</span>
            </h1>
            <HeroCharacter />
            <div className="hero-end">
              <p><Icon name="code" /> Software Developer</p>
              <a href="#about" className="round-link" aria-label="Scroll to About"><Icon name="down" /></a>
            </div>
          </section>
        </div>
        <div className="sky-descent">
          <div className="sky-backdrop" aria-hidden="true">
            <div className="sky-clouds sky-clouds-distant">
              <span /><span /><span /><span />
            </div>
            <div className="sky-clouds sky-clouds-near">
              <span /><span /><span /><span />
            </div>
          </div>
          <section className="about wrap" id="about" aria-labelledby="about-title">
            <div className="about-copy">
              <p className="section-label">About me</p>
              <h2 id="about-title">A life behind<br />the <span>keyboard.</span></h2>
              <div className="about-story">
                <AboutStatement text="I’m Aswin, a software developer working across full-stack development and applied AI. I build tools that take repetitive work off people’s plates, and small games that give them a reason to take a break." />
                <CodeSketches />
              </div>
              <a className="inline-link" href="#work">See what I’ve built <Icon name="down" /></a>
            </div>
          </section>

          <section className="work" id="work" aria-labelledby="work-title">
            <div className="wrap">
              <header className="section-heading">
                <h2 id="work-title" data-text-reveal="rise">Selected work<span>.</span></h2>
                <p>From a drifting game inside VS Code to tools for working with data.</p>
              </header>
              <ProjectPostcards projects={projects} />
            </div>
          </section>

          <ExperienceRoute />
        </div>
      </main>

      <footer className="footer" id="contact" aria-labelledby="contact-title">
        <div className="sky-backdrop sky-footer" aria-hidden="true">
          <div className="sky-clouds sky-clouds-twilight">
            <span /><span /><span />
          </div>
        </div>
        <div className="wrap">
          <header>
            <p className="section-label">Get in touch</p>
            <h2 id="contact-title" data-text-reveal="underline">Let’s build<br /><span className="footer-underline">something<span>.</span></span></h2>
          </header>
          <div className="fall-landing" aria-hidden="true" hidden>
            <div className="fall-ground" />
            <svg className="fall-splash" viewBox="0 0 260 80" focusable="false">
              <path d="M9 48c19 1 31-10 57-11 21 0 29 4 43-1 13-5 9-13 21-12 8 1 12 11 24 13 20 4 36-3 60 2 15 3 24 8 39 8-12 5-32 5-57 7-30 4-49 1-65 5-24 5-45-1-62-1-21 0-43-4-60-10Z" fill="#841e25" />
              <path d="M38 36c-6-4-13-3-17-1 5 4 11 5 17 1Zm47-12c-9-8-16-10-20-8 1 5 12 10 20 8Zm32-12c-4-5-10-8-14-6 1 4 9 7 14 6Zm34 5c2-7 8-12 12-10 0 6-7 11-12 10Zm39 10c3-7 12-12 18-10-2 5-13 10-18 10Zm24 33c-8 1-11 5-9 7 4 3 13 1 16-3-1-2-3-4-7-4ZM57 63c-10 0-15 5-12 7 4 2 10-1 12-7Z" fill="#ab3037" />
              <path d="M77 48c19-4 33 1 52-4 20-4 45 0 63 1-23 1-37 1-61 8-17 4-38-2-54-5Z" fill="#5a141c" />
            </svg>
          </div>
          <div className="footer-end">
            <a href={`mailto:${profile.email}`}>{profile.email} <Icon name="diagonal" /></a>
            <div>
              <a href={profile.github} target="_blank" rel="noreferrer">GitHub <Icon name="diagonal" /></a>
              <a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn <Icon name="diagonal" /></a>
            </div>
            <a className="footer-top" href="#top">Back to top <Icon name="up" /></a>
          </div>
        </div>
      </footer>
      <FallingCharacter />
      <TextReveals />
    </>
  );
}
