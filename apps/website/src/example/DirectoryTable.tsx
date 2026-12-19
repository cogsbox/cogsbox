import { createCogsState } from "cogsbox-state";
import { tablePlugin } from "./plugin";
import { workspace } from "./tableData";

const { useCogsState } = createCogsState({ workspace }, { plugins: [tablePlugin] });

export function DirectoryTable({ list }: { list: "contacts" | "companies" }) {
  const { contacts, companies } = useCogsState("workspace");

  if (list === "contacts") return contacts.$table(["name", "city"]);
  return companies.$table(["company", "employees"]);
}
