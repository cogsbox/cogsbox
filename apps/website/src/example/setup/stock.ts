import { createCogsState, createPluginContext } from "cogsbox-state";

const { createPlugin } = createPluginContext();

const stockPlugin = createPlugin("stock").number({
  adjust: (ctx, amount: number) => {
    ctx.$update(Math.max(0, ctx.$get() + amount));
  },
});

export const { useCogsState } = createCogsState(
  { stock: { lamps: 3 } },
  { plugins: [stockPlugin] },
);
