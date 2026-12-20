import { useRef } from "react";
import { createPluginContext } from "cogsbox-state";
import { z } from "zod";

const { createPlugin } = createPluginContext();

// Custom methods
createPlugin("stock")
  .initialState(() => ({ stock: { lamps: 3 } }))
  .root({ reset: (ctx) => ctx.$update({ lamps: 3 }) })
  .number({ double: (ctx) => ctx.$get() * 2 })
  .at((s) => s.lamps, {
    sell: (ctx) => ctx.$update(Math.max(0, ctx.$get() - 1)),
  });

// Initial state
createPlugin("defaults").initialState(() => ({
  stock: { lamps: 3, desks: 5 },
}));

// State updates
const inventory = createPluginContext({
  options: z.object({ limit: z.number() }),
});
inventory.createPlugin("limit").transformState(({ options, getState, initialiseState }) => {
  const stock = getState();
  if (stock.lamps > options.limit) {
    initialiseState({ ...stock, lamps: options.limit });
  }
});

// Metadata
createPlugin("edits").field({
  markEdited: (ctx) => {
    ctx.setFieldMetaData({ edited: true });
    ctx.notifyPluginMeta();
  },
  wasEdited: (ctx) => {
    ctx.watchPluginMeta();
    return ctx.getFieldMetaData()?.edited;
  },
});

// Event listeners
createPlugin("log")
  .onUpdate(({ update }) => console.log(update))
  .onFormUpdate(({ event }) => console.log(event));

// React hooks
createPlugin("counter")
  .useHook(() => useRef(0))
  .onUpdate(({ hookData }) => {
    if (hookData) hookData.current += 1;
  });
