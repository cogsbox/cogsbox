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
      {basket.$map((line) => {
        const item = line.item.$get();
        return (
          <div key={item}>
            <strong>
              {item} × {line.count.$get()}
            </strong>
            <button aria-label={`Remove ${item}`} onClick={() => line.$cutThis()}>
              Remove
            </button>
          </div>
        );
      })}
    </>
  );
}
