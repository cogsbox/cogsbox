import { createSchemaBox, s, schema } from "cogsbox-shape";
import { createCogsState } from "cogsbox-state";
import { tablePlugin } from "../plugin";

const product = schema({
  _tableName: "products",
  item: s.sqlite({ type: "text" }),
  stock: s.sqlite({ type: "int" }),
});
const box = createSchemaBox({ product }, {});
const products = box.product.schemas.client.array().parse([
  { item: "Lamp", stock: 14 },
  { item: "Stool", stock: 3 },
  { item: "Shelf", stock: 0 },
]);

const { useCogsState } = createCogsState({ shop: { products } }, { plugins: [tablePlugin] });

export default function Register() {
  const shop = useCogsState("shop");
  return shop.products.$table(["item", "stock"]);
}
