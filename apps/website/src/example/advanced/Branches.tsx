import { useCogsState } from "./inventory";

export default function Branches() {
  const inventory = useCogsState("inventory");
  const west = inventory.westSelected;
  const branch = west.$get() ? "west" : "east";

  return (
    <>
      <div>
        <button aria-pressed={branch === "east"} onClick={() => west.$update(false)}>
          East
        </button>
        <button aria-pressed={branch === "west"} onClick={() => west.$update(true)}>
          West
        </button>
      </div>
      {inventory[branch].$table(["item", "stock", "room"], {
        filterBy: "room",
        customize: true,
        pageSize: 3,
      })}
    </>
  );
}
