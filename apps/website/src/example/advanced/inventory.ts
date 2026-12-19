import { createCogsState } from "cogsbox-state";
import { tablePlugin } from "../plugin";

const products = [
  { item: "Lamp", room: "Office", stock: 14, price: 4900 },
  { item: "Stool", room: "Kitchen", stock: 3, price: 8900 },
  { item: "Shelf", room: "Office", stock: 0, price: 12500 },
  { item: "Rug", room: "Hall", stock: 8, price: 7900 },
  { item: "Desk", room: "Office", stock: 7, price: 32900 },
  { item: "Clock", room: "Kitchen", stock: 22, price: 2700 },
  { item: "Bench", room: "Hall", stock: 5, price: 13500 },
  { item: "Tray", room: "Kitchen", stock: 10, price: 1500 },
];

export const { useCogsState } = createCogsState(
  {
    inventory: {
      westSelected: false,
      layout: products,
      catalog: products,
      pricing: products,
      east: products.slice(0, 5),
      west: products.slice(3),
    },
  },
  { plugins: [tablePlugin] },
);
