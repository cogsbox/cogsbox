import { createFileRoute, useHydrated } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { Icon, Logo } from "../Icons";
import { AgentArt, ShapeArt, StateArt } from "../Illustrations";
import { libraries, names, descriptions, type StepId } from "../catalog";
import { Example, Installer } from "../Example";
import { AgentGuide } from "../AgentGuide";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  const [step, setStep] = useState<StepId>("schema");
  const install = useRef<HTMLDialogElement>(null);
  return (
    <div id="cogsbox" aria-busy={!useHydrated()}>
      <div className="cb-page">
        <header className="cb-mast">
          <h1 className="cb-brand">
            <a href="#cogsbox">
              <Logo />
              Cogsbox
            </a>
          </h1>
          <nav className="cb-headnav" aria-label="Main navigation">
            <a href="#examples">Features</a>
            <a href="/examples">Examples</a>
            <a href="#ai">
              <span className="cb-long">AI &amp; code</span>
              <span className="cb-short">AI</span>
            </a>
            <button
              className="cb-install"
              aria-haspopup="dialog"
              aria-controls="installation"
              onClick={() => install.current?.showModal()}
            >
              <Icon name="install" />
              Install
            </button>
          </nav>
        </header>
        <main>
          <div className="cb-twins">
            {libraries.map((id) => (
              <article className="cb-product" key={id} data-lib={id}>
                <div className="cb-intro">
                  <h2>{names[id]}</h2>
                  <p>{descriptions[id]}</p>
                  <a
                    href="#examples"
                    onClick={() => setStep(id === "shape" ? "schema" : "reactive")}
                  >
                    {id === "shape" ? "Try Shape" : "Try State"} <Icon name="down" size={18} />
                  </a>
                </div>
                <div className="cb-figure" aria-hidden="true">
                  {id === "shape" ? <ShapeArt /> : <StateArt />}
                </div>
              </article>
            ))}
          </div>
          <section className="cb-agent-banner" aria-labelledby="agent-title">
            <AgentArt />
            <div>
              <h2 id="agent-title">A pit of success for coding agents.</h2>
              <p>
                An agent adding a form can read the field rules in Shape and use State to update the
                data.
              </p>
            </div>
            <a href="#ai">
              See how it works <Icon name="down" size={18} />
            </a>
          </section>
          <section className="cb-examples" id="examples" aria-labelledby="examples-title">
            <Example step={step} choose={setStep} />
          </section>
          <section id="ai" className="cb-ai" aria-label="AI-assisted development">
            <AgentGuide />
          </section>
        </main>
        <dialog
          id="installation"
          aria-labelledby="install-title"
          ref={install}
          onClick={(e) => {
            if (e.target === e.currentTarget) install.current?.close();
          }}
        >
          <Installer close={() => install.current?.close()} />
        </dialog>
      </div>
    </div>
  );
}
