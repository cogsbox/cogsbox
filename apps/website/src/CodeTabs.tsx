import { useId, useState } from "react";
import { TabList } from "./TabList";
import { WalkthroughCode } from "./WalkthroughCode";

type Tab = { file: string; source: string; match?: RegExp; revealMatch?: boolean | RegExp };
type Props = {
  files: Tab[];
  initial?: number;
  label?: string;
  selected?: number;
  onSelect?: (index: number) => void;
};
export function CodeTabs({ files, initial, label = "Client code", selected, onSelect }: Props) {
  const id = useId();
  const [local, setLocal] = useState(initial ?? files.length - 1);
  const active = selected ?? local;
  const setActive = onSelect ?? setLocal;
  return (
    <section className="cb-code cb-usage" aria-label={label}>
      <TabList
        className="cb-file-tabs"
        label="Example files"
        id={id}
        tabs={files.map(({ file }) => file)}
        active={active}
        onSelect={setActive}
      />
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
