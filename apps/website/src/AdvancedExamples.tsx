import { Link } from "@tanstack/react-router";
import { Fragment, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { PluginRunner } from "cogsbox-state";
import { examples, libraries } from "./recipes";
import { CodeTabs } from "./CodeTabs";
import { ExampleNote } from "./ExampleNote";
import { RelationsGuide } from "./RelationsGuide";
import { Icon } from "./Icons";
import { PluginGuide, PluginOverview } from "./PluginGuide";
import { result as validationRows } from "./example/advanced/shape/Layers";

function ValidationResults() {
  return (
    <div className="cb-validation-results">
      <table className="cb-data-table" aria-label="Username validation">
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Client</th>
            <th scope="col">Checked</th>
            <th scope="col">Server</th>
          </tr>
        </thead>
        <tbody>
          {validationRows.map(({ name, client, checked, server }) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              <td>{client ? "Pass" : "Fail"}</td>
              <td>{checked ? "Pass" : "Fail"}</td>
              <td>{server ? "Pass" : "Fail"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function LiveExample({ children }: { children: ReactNode }) {
  return (
    <section className="cb-live" aria-label="Live example">
      <h3>
        <Icon name="client" size={20} />
        Live example
      </h3>
      <div className="cb-recipe">
        <PluginRunner>{children}</PluginRunner>
      </div>
    </section>
  );
}

function showExample(slug: string, keepMenu = false) {
  const panel = document.querySelector<HTMLElement>(".cb-browser > .cb-lab");
  if (!panel) return;
  const section =
    document.getElementById("relation-" + slug) ?? document.getElementById("plugin-" + slug);
  if (getComputedStyle(panel).overflowY === "auto") {
    panel.scrollTop = section?.offsetTop ?? 0;
  } else if (!keepMenu) {
    (section ?? panel).scrollIntoView({ block: "start" });
  }
}

export function AdvancedExamples({ selected }: { selected?: string }) {
  const [query, search] = useState("");
  const [reading, setReading] = useState("");
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const active = examples.find((item) => item.slug === selected) ?? examples[0]!;
  const matches = examples.filter((item) =>
    terms.length
      ? terms.every((term) => item.searchText.includes(term))
      : item.library === active.library,
  );
  const current = matches.includes(active) ? active : matches[0];
  const groups = [...new Set(matches.map((item) => item.group))];
  const menu = useRef<HTMLElement>(null);
  const activeLink = useRef<HTMLAnchorElement>(null);
  const switchingLibrary = useRef(false);
  const filtering = terms.length > 0;
  const chapter = current && "walkthrough" in current && !filtering ? reading : "";
  const hasChapters = (current?.plugin?.items.length ?? 0) > 1;

  useLayoutEffect(() => {
    if (!filtering) showExample(selected ?? "", !selected || switchingLibrary.current);
    switchingLibrary.current = false;
  }, [selected, filtering]);

  useLayoutEffect(() => {
    const list = menu.current;
    const link = activeLink.current;
    if (!list || !link) return;
    const bounds = list.getBoundingClientRect();
    const item = link.getBoundingClientRect();
    if (link === list.querySelector("a")) list.scrollTop = 0;
    else if (item.top < bounds.top) list.scrollTop += item.top - bounds.top;
    else if (item.bottom > bounds.bottom) list.scrollTop += item.bottom - bounds.bottom;
  }, [current, filtering]);

  function choose(slug: string, keepMenu = false) {
    search("");
    if (slug === selected && !filtering) showExample(slug, keepMenu);
    else switchingLibrary.current = keepMenu;
  }

  return (
    <section className="cb-builder cb-advanced" id="advanced" aria-labelledby="advanced-title">
      <div className="cb-advanced-head">
        <h1 id="advanced-title">Examples</h1>
        <input
          type="search"
          aria-label="Search examples"
          value={query}
          onChange={(event) => search(event.target.value)}
          placeholder={`Search ${examples.length} examples or methods`}
        />
      </div>
      <nav aria-label="Libraries" className="cb-libraries">
        {libraries.map((library) => {
          const first = examples.find((item) => item.library === library)!.slug;
          return (
            <Link
              key={library.title}
              to="/examples"
              search={{ example: first }}
              resetScroll={false}
              onClick={() => choose(first, true)}
              data-selected={library === current?.library}
            >
              {library.title}
            </Link>
          );
        })}
      </nav>
      {current ? (
        <div className="cb-browser">
          <nav ref={menu} className="cb-index" aria-label="Example menu">
            {groups.map((group) => (
              <div key={group.title}>
                <h2>{group.title}</h2>
                {group.items.map((entry) => {
                  const item = matches.find((match) => match.entry === entry);
                  if (!item) return null;
                  const chapters =
                    hasChapters && item.entry === current.entry
                      ? matches.filter((match) => match.entry === item.entry)
                      : [];
                  const activeChapter =
                    chapters.find(({ slug }) => slug === reading)?.slug ?? current.slug;
                  return (
                    <Fragment key={item.id}>
                      <Link
                        ref={entry === current.entry ? activeLink : undefined}
                        to="/examples"
                        search={{ example: item.slug }}
                        resetScroll={false}
                        onClick={() => choose(item.slug)}
                        data-selected={chapter ? item.slug === chapter : entry === current.entry}
                      >
                        {entry.title}
                      </Link>
                      {chapters.length > 0 && (
                        <ul
                          className="cb-example-chapters"
                          aria-label={item.plugin?.title + " chapters"}
                        >
                          {chapters.map((step) => (
                            <li key={step.id}>
                              <Link
                                to="/examples"
                                search={{ example: step.slug }}
                                resetScroll={false}
                                onClick={() => choose(step.slug)}
                                data-reading={step.slug === activeChapter}
                              >
                                {step.title}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </Fragment>
                  );
                })}
              </div>
            ))}
          </nav>
          {"overview" in current ? (
            <PluginOverview />
          ) : "walkthrough" in current ? (
            <RelationsGuide target={terms.length ? "" : current.slug} onRead={setReading} />
          ) : current.plugin ? (
            <PluginGuide
              key={current.plugin.title}
              plugin={current.plugin}
              target={current.id}
              onRead={hasChapters && !filtering ? setReading : undefined}
            />
          ) : (
            <div
              className="cb-lab"
              data-lib={current.library.title === "Shape" ? "shape" : "state"}
            >
              <header className="cb-instruction" aria-live="polite">
                <h2>{current.entry.title}</h2>
                <ExampleNote>{current.note}</ExampleNote>
              </header>
              <div className="cb-state-example" key={current.id} data-schema={"result" in current}>
                <CodeTabs files={current.files} initial={0} label="Example code" />
                {"result" in current ? (
                  <section className="cb-live" aria-label="Schema result">
                    <h3>Result</h3>
                    {current.id === "Layers" ? (
                      <ValidationResults />
                    ) : (
                      <pre>
                        {JSON.stringify(
                          typeof current.result === "function" ? current.result() : current.result,
                          null,
                          2,
                        )}
                      </pre>
                    )}
                  </section>
                ) : (
                  <LiveExample>
                    <current.Demo />
                  </LiveExample>
                )}
              </div>
              <a className="cb-back-menu" href="#advanced">
                Back to examples menu
              </a>
            </div>
          )}
        </div>
      ) : (
        <p role="status">
          No matching examples. <button onClick={() => search("")}>Clear search</button>
        </p>
      )}
    </section>
  );
}
