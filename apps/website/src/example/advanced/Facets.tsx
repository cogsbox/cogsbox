import { useCogsState } from "./inventory";

export default function Facets() {
  const { catalog } = useCogsState("inventory");
  return catalog.$table({
    columns: ["item", "room", "stock"],
    filterBy: "room",
    pageSize: 2,
  });
}
