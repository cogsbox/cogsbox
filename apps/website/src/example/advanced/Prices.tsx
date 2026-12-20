import { useCogsState } from "./inventory";

export default function Prices() {
  const { pricing } = useCogsState("inventory");
  return pricing.$table(["item", "price", "stock"], {
    labels: { price: "Retail", stock: "Units" },
    format: {
      price: (cents) =>
        (Number(cents) / 100).toLocaleString("en-US", { style: "currency", currency: "USD" }),
      stock: (n) => (n === 0 ? <strong>Sold out</strong> : String(n)),
    },
    pageSize: 5,
  });
}
