import { useCogsState } from "./inventory";

export default function Columns() {
  const { layout } = useCogsState("inventory");
  return layout.$table({
    columns: ["item", "room", "stock"],
    customize: true,
    pageSize: 3,
  });
}
