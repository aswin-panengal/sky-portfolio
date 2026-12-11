import { profile } from "../../content/portfolio";
import { Icon } from "../shared/icon";
import { SectionTitle } from "../shared/section-title";
import { BackToTop } from "./back-to-top";
import { DinoRunner } from "./dino-runner";

export function ContactFooter() {
  return (
    <footer className="footer" id="contact" aria-labelledby="contact-title">
      <div className="sky-backdrop sky-footer" aria-hidden="true">
        <div className="sky-clouds sky-clouds-twilight">
          <span /><span /><span />
        </div>
      </div>
      <div className="wrap">
        <header>
          <p className="section-label" data-text-reveal="copy">Get in touch</p>
          <SectionTitle id="contact-title" lines={[{ text: "Let’s build" }, { text: "something", accent: ".", className: "footer-underline" }]} />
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
          <div className="footer-socials">
            <a href={profile.github} target="_blank" rel="noreferrer">GitHub <Icon name="diagonal" /></a>
            <a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn <Icon name="diagonal" /></a>
          </div>
          <BackToTop />
          <DinoRunner />
        </div>
      </div>
    </footer>
  );
}
