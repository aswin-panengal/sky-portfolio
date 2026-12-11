import { projects } from "../../content/portfolio";
import { SectionTitle } from "../shared/section-title";
import { ProjectPostcards } from "./project-postcards";

export function WorkSection() {
  return (
    <section className="work" id="work" aria-labelledby="work-title">
      <div className="wrap">
        <header className="section-heading">
          <SectionTitle id="work-title" lines={[{ text: "Selected work", accent: "." }]} />
          <p data-text-reveal="copy">From a drifting game inside VS Code to tools for working with data.</p>
        </header>
        <ProjectPostcards projects={projects} />
      </div>
    </section>
  );
}
