import { createCogsState } from "cogsbox-state";
import { tablePlugin } from "../plugin";

const products = [
  { item: "Lamp", stock: 14 },
  { item: "Stool", stock: 3 },
  { item: "Shelf", stock: 0 },
];

const { useCogsState } = createCogsState({ products }, { plugins: [tablePlugin] });

export default function Register() {
  const products = useCogsState("products");
  return products.$table(["item", "stock"], { pageSize: 3 });
}
