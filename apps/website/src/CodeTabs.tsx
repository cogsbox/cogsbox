import { useId, useState } from "react";
import { WalkthroughCode } from "./WalkthroughCode";

type TabFile = { file: string; source: string; match?: RegExp };
type Props = { files: TabFile[]; initial?: number; label?: string };
export function CodeTabs({ files, initial, label = "Client code" }: Props) {
  const id = useId();
  const [active, setActive] = useState(initial ?? files.length - 1);
  return (
    <section className="cb-code cb-usage" aria-label={label}>
      <div className="cb-file-tabs" role="tablist" aria-label="Example files">
        {files.map(({ file }, index) => (
          <button
            key={file}
            type="button"
            role="tab"
            id={id + "-tab-" + index}
            aria-controls={id + "-panel-" + index}
            aria-selected={index === active}
            tabIndex={index === active ? 0 : -1}
            onClick={() => setActive(index)}
            onKeyDown={(event) => {
              const next = {
                ArrowLeft: (index + files.length - 1) % files.length,
                ArrowRight: (index + 1) % files.length,
                Home: 0,
                End: files.length - 1,
              }[event.key];
              if (next === undefined) return;
              event.preventDefault();
              setActive(next);
              document.getElementById(id + "-tab-" + next)?.focus();
            }}
          >
            {file}
          </button>
        ))}
      </div>
      {files.map((code, index) => (
        <div
          key={code.file}
          role="tabpanel"
          tabIndex={0}
          id={id + "-panel-" + index}
          aria-labelledby={id + "-tab-" + index}
          hidden={index !== active}
        >
          {index === active && <WalkthroughCode {...code} />}
        </div>
      ))}
    </section>
  );
}
