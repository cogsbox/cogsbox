import { useState } from "react";
import { examples, libraries, names, type Library } from "./catalog";
import { Icon } from "./Icons";
import { Code } from "./Code";
import { Transforms, Email, Inference, type Column } from "./ShapeExamples";
import { Nested, Form, Products } from "./StateExamples";

export function Example({ lib, index }: { lib: Library; index: number }) {
  const [column, select] = useState<Column>("int");
  const [ascending, setAscending] = useState(true);
  const demo = examples[lib][index];
  if (!demo) throw new Error("Unknown example for " + lib);
  const source = demo.code
    .replace('"int"', '"' + column + '"')
    .replace("a.price - b.price", ascending ? "a.price - b.price" : "b.price - a.price");
  const views = {
    shape: [<Transforms />, <Email />, <Inference column={column} select={select} />],
    state: [
      <Nested />,
      <Form />,
      <Products ascending={ascending} reverse={() => setAscending(!ascending)} />,
    ],
  };
  return (
    <div className="cb-ex">
      <div className="cb-live">
        <header className="cb-title">
          <h3>{demo.title}</h3>
          <p className="cb-note">{demo.note}</p>
        </header>
        <div className="cb-result">{views[lib][index]}</div>
      </div>
      <Code file={demo.file} source={source} />
    </div>
  );
}

export function Installer({ close }: { close: () => void }) {
  const [manager, setManager] = useState("npm");
  return (
    <div className="cb-installer">
      <div className="cb-row">
        <h2 id="install-title">Install Cogsbox</h2>
        <button aria-label="Close installation" onClick={close}>
          <Icon name="close" size={22} />
        </button>
      </div>
      <p>Choose a package manager, then copy the command for the library you need.</p>
      <div className="cb-controls" role="group" aria-label="Package manager">
        {["npm", "pnpm", "yarn"].map((name) => (
          <button
            key={name}
            className="cb-choice"
            aria-pressed={manager === name}
            onClick={() => setManager(name)}
          >
            {name}
          </button>
        ))}
      </div>
      {libraries.map((lib) => (
        <Command
          key={manager + lib}
          library={lib}
          command={
            manager +
            (manager === "npm" ? " install " : " add ") +
            "cogsbox-" +
            lib +
            (lib === "shape" ? " zod@4" : "")
          }
        />
      ))}
    </div>
  );
}

function Command({ library, command }: { library: Library; command: string }) {
  const [status, setStatus] = useState("Copy");
  async function copy() {
    try {
      await navigator.clipboard.writeText(command);
      setStatus("Copied");
    } catch {
      setStatus("Select and copy manually");
    }
  }
  return (
    <div className="cb-command">
      <code>{command}</code>
      <button onClick={copy} aria-label={status + " install command for " + names[library]}>
        <Icon name={status === "Copied" ? "tick" : "copy"} />
        {status}
      </button>
    </div>
  );
}
