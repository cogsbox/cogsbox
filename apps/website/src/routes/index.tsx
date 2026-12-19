import { createFileRoute, useHydrated } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { Icon, Logo } from "../Icons";
import { ShapeArt, StateArt } from "../Illustrations";
import { libraries, names, descriptions, examples, type Library } from "../catalog";
import { Example, Installer } from "../Example";
import { AgentGuide } from "../AgentGuide";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  const [lib, setLib] = useState<Library>("shape");
  const [index, setIndex] = useState(0);
  const install = useRef<HTMLDialogElement>(null);
  function choose(library: Library, position: number) {
    setLib(library);
    setIndex(position);
  }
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
            <a href="#examples">Examples</a>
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
                  <a href="#examples" onClick={() => choose(id, 0)}>
                    Try {names[id]} <Icon name="down" size={18} />
                  </a>
                </div>
                <div className="cb-figure" aria-hidden="true">
                  {id === "shape" ? <ShapeArt /> : <StateArt />}
                </div>
              </article>
            ))}
          </div>
          <section className="cb-examples" id="examples" aria-labelledby="examples-title">
            <h2 id="examples-title">Interactive examples</h2>
            <div className="cb-work">
              <nav aria-label="Library examples">
                {libraries.map((id) => (
                  <div key={id} className="cb-menu" data-lib={id}>
                    <h3>
                      <Icon name={id} size={23} />
                      {names[id]}
                    </h3>
                    {examples[id].map((demo, i) => (
                      <button
                        key={demo.label}
                        aria-pressed={id === lib && i === index}
                        onClick={() => choose(id, i)}
                      >
                        {demo.label}
                        <Icon name="right" />
                      </button>
                    ))}
                  </div>
                ))}
              </nav>
              <div className="cb-lab" data-lib={lib}>
                <Example key={lib + index} lib={lib} index={index} />
              </div>
            </div>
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
