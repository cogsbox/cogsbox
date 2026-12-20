import { createCogsState, createPluginContext, type MethodContext } from "cogsbox-state";

type History = { past: number[]; future: number[] };
const { createPlugin } = createPluginContext();

const historyPlugin = createPlugin("history").number({ history });

function history(ctx: MethodContext<number>) {
  ctx.watchPluginMeta();
  const value = ctx.$get();
  const { past, future }: History = ctx.getFieldMetaData() ?? { past: [], future: [] };

  function move(to: number, stacks: History) {
    ctx.$update(to);
    ctx.setFieldMetaData(stacks);
    ctx.notifyPluginMeta();
  }

  return {
    value,
    set: (next: number) => move(next, { past: [value, ...past].slice(0, 20), future: [] }),
    undo: past.length
      ? () => move(past[0]!, { past: past.slice(1), future: [value, ...future] })
      : undefined,
    redo: future.length
      ? () => move(future[0]!, { past: [value, ...past], future: future.slice(1) })
      : undefined,
  };
}

const { useCogsState } = createCogsState(
  { counts: { Lamp: 14, Desk: 7, Stool: 3 } },
  { plugins: [historyPlugin] },
);

export default function History() {
  const counts = useCogsState("counts");
  return (
    <>
      <table className="cb-data-table cb-stock">
        <thead>
          <tr>
            <th>Item</th>
            <th>Stock</th>
            <th>History</th>
          </tr>
        </thead>
        <tbody>
          {(["Lamp", "Desk", "Stool"] as const).map((item) => {
            const { value, set, undo, redo } = counts[item].$history();
            return (
              <tr key={item}>
                <th scope="row">{item}</th>
                <td>
                  <div>
                    <button
                      aria-label={`Decrease ${item}`}
                      disabled={!value}
                      onClick={() => set(value - 1)}
                    >
                      −
                    </button>
                    <output aria-label={`${item} stock`}>{value}</output>
                    <button aria-label={`Increase ${item}`} onClick={() => set(value + 1)}>
                      +
                    </button>
                  </div>
                </td>
                <td>
                  <div>
                    <button aria-label={`Undo ${item}`} disabled={!undo} onClick={undo}>
                      Undo
                    </button>
                    <button aria-label={`Redo ${item}`} disabled={!redo} onClick={redo}>
                      Redo
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <strong>Current quantities</strong>
      <pre>{JSON.stringify(counts.$get(), null, 2)}</pre>
    </>
  );
}
