import { createFileRoute, useHydrated } from "@tanstack/react-router";
import { Logo } from "../Icons";
import { AdvancedExamples } from "../AdvancedExamples";

export const Route = createFileRoute("/examples")({
  validateSearch: (search): { example?: string } =>
    typeof search.example === "string" ? { example: search.example } : {},
  head: () => ({ meta: [{ title: "Examples | Cogsbox" }] }),
  component: ExamplesPage,
});

const legacyExamples: Record<string, string> = {
  rows: "relations",
  box: "relations",
  methods: "history",
  metadata: "history",
};

function ExamplesPage() {
  const { example } = Route.useSearch();
  return (
    <div id="cogsbox" aria-busy={!useHydrated()}>
      <div className="cb-page">
        <header className="cb-mast">
          <div className="cb-brand">
            <a href="/">
              <Logo />
              Cogsbox
            </a>
          </div>
          <nav className="cb-headnav" aria-label="Main navigation">
            <a href="/#examples">Features</a>
            <a href="/examples" aria-current="page">
              Examples
            </a>
            <a href="/#ai">
              <span className="cb-long">AI &amp; code</span>
              <span className="cb-short">AI</span>
            </a>
          </nav>
        </header>
        <main>
          <AdvancedExamples
            selected={
              example && Object.hasOwn(legacyExamples, example) ? legacyExamples[example] : example
            }
          />
        </main>
      </div>
    </div>
  );
}
