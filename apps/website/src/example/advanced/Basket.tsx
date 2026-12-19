import { createCogsState } from "cogsbox-state";

const { useCogsState } = createCogsState({
  basket: [{ item: "Lamp", count: 1 }],
});

export default function Basket() {
  const basket = useCogsState("basket");
  function add(item: string) {
    basket.$uniqueInsert({ item, count: 1 }, ["item"], (existing) => ({
      ...existing,
      count: existing.count + 1,
    }));
  }
  return (
    <>
      <div>
        <button onClick={() => add("Lamp")}>Add lamp</button>
        <button onClick={() => add("Desk")}>Add desk</button>
      </div>
      {basket.$get().map((line, index) => (
        <div key={line.item}>
          <strong>
            {line.item} × {line.count}
          </strong>
          <button onClick={() => basket.$cut(index)}>Remove</button>
        </div>
      ))}
    </>
  );
}
