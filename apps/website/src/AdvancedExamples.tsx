import { Link } from "@tanstack/react-router";
import { useLayoutEffect, useRef, useState } from "react";
import { PluginRunner } from "cogsbox-state";
import { examples, libraries } from "./recipes";
import { CodeTabs } from "./CodeTabs";
import { ExampleNote } from "./ExampleNote";
import { RelationsGuide } from "./RelationsGuide";
import { Icon } from "./Icons";

function showExample(slug: string, keepMenu = false) {
  const panel = document.querySelector<HTMLElement>(".cb-browser > .cb-lab");
  if (!panel) return;
  const section = document.getElementById("relation-" + slug);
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
  const variants = examples.filter((item) => item.entry === current?.entry);
  const menu = useRef<HTMLElement>(null);
  const activeLink = useRef<HTMLAnchorElement>(null);
  const switchingLibrary = useRef(false);
  const filtering = terms.length > 0;
  const chapter = current && "walkthrough" in current && !filtering ? reading : "";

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
                  return (
                    <Link
                      key={item.id}
                      ref={entry === current.entry ? activeLink : undefined}
                      to="/examples"
                      search={{ example: item.slug }}
                      resetScroll={false}
                      onClick={() => choose(item.slug)}
                      data-selected={chapter ? item.slug === chapter : entry === current.entry}
                    >
                      {entry.title}
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>
          {"walkthrough" in current ? (
            <RelationsGuide target={terms.length ? "" : current.slug} onRead={setReading} />
          ) : (
            <div
              className="cb-lab"
              data-lib={
                current.plugin ? "plugin" : current.library.title === "Shape" ? "shape" : "state"
              }
            >
              <header className="cb-instruction" aria-live="polite">
                <h2>{current.entry.title}</h2>
                {variants.length > 1 && (
                  <nav aria-label={current.entry.title + " examples"} className="cb-variants">
                    {variants.map((item) => (
                      <Link
                        key={item.id}
                        to="/examples"
                        search={{ example: item.slug }}
                        resetScroll={false}
                        onClick={() => choose(item.slug)}
                        data-selected={current === item}
                      >
                        {item.title}
                      </Link>
                    ))}
                  </nav>
                )}
                <ExampleNote>{current.note}</ExampleNote>
              </header>
              <div className="cb-state-example" key={current.id} data-schema={"result" in current}>
                <CodeTabs
                  files={current.files}
                  initial={current.id === "Register" ? 1 : 0}
                  label="Example code"
                />
                {"result" in current ? (
                  <section className="cb-live" aria-label="Schema result">
                    <h3>Result</h3>
                    <pre>
                      {JSON.stringify(
                        typeof current.result === "function" ? current.result() : current.result,
                        null,
                        2,
                      )}
                    </pre>
                  </section>
                ) : (
                  <section className="cb-live" aria-label="Live example">
                    <h3>
                      <Icon name="client" size={20} />
                      Live example
                    </h3>
                    <div
                      className={current.plugin?.layout === "table" ? "cb-table-demo" : "cb-recipe"}
                    >
                      <PluginRunner>
                        <current.Demo />
                      </PluginRunner>
                    </div>
                  </section>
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
