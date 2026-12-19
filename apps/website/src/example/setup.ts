import { createShapePlugin } from "cogsbox-shape/state";
import { createCogsState } from "cogsbox-state";
import { box } from "./schema";

const plugin = createShapePlugin(box);
export const { useCogsState } = createCogsState({}, { plugins: [plugin] });
