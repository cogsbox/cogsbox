import { useEffect } from "react";
import { z } from "zod";
import { createCogsState, createPluginContext } from "cogsbox-state";

const order = z.object({ supplier: z.string(), notes: z.string() });
const empty = { supplier: "", notes: "" };
const { createPlugin } = createPluginContext();

type Order = z.infer<typeof order>;

const draftPlugin = createPlugin("draft")
  .useHook(({ stateKey, initialiseState }) => {
    const key = "draft:" + stateKey;
    useEffect(() => restore(key, initialiseState), [key, initialiseState]);
    return key;
  })
  .onUpdate(({ hookData: key, getState }) => {
    if (key) save(key, order.parse(getState()));
  })
  .root({ clearDraft: (ctx) => ctx.$update(empty) });

function restore(key: string, initialiseState: (data: Order) => void) {
  try {
    const saved = sessionStorage.getItem(key);
    if (!saved) return;
    const draft = order.safeParse(JSON.parse(saved));
    if (draft.success) initialiseState(draft.data);
  } catch {
    console.warn("This tab could not restore the draft.");
  }
}

function save(key: string, draft: Order) {
  try {
    if (draft.supplier || draft.notes) sessionStorage.setItem(key, JSON.stringify(draft));
    else sessionStorage.removeItem(key);
  } catch {
    console.warn("This tab could not save the draft.");
  }
}

const { useCogsState } = createCogsState({ stockOrder: empty }, { plugins: [draftPlugin] });

// The examples page mounts <PluginRunner> above this editor.
export default function Draft() {
  const draft = useCogsState("stockOrder");
  return (
    <>
      <label>
        Supplier
        <input
          placeholder="Oak & Co."
          value={draft.supplier.$get()}
          onChange={(e) => draft.supplier.$update(e.target.value)}
        />
      </label>
      <label>
        Order notes
        <textarea
          placeholder="Restock six desk lamps"
          rows={3}
          value={draft.notes.$get()}
          onChange={(e) => draft.notes.$update(e.target.value)}
        />
      </label>
      <div>
        <button onClick={() => location.reload()}>Reload tab</button>
        <button
          disabled={!draft.supplier.$get() && !draft.notes.$get()}
          onClick={() => draft.$clearDraft()}
        >
          Clear draft
        </button>
      </div>
    </>
  );
}
