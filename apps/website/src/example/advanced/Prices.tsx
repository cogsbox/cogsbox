import { useCogsState } from "./inventory";

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

export default function Prices() {
  const { pricing } = useCogsState("inventory");
  return pricing.$table({
    columns: ["item", "price", "stock"],
    labels: { price: "Retail", stock: "Units" },
    format: {
      price: (cents) => usd.format(Number(cents) / 100),
      stock: (n) => (n === 0 ? <strong>Sold out</strong> : String(n)),
    },
    pageSize: 5,
  });
}
