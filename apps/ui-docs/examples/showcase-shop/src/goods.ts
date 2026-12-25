// What the shop sells, how it delivers, and what a parcel goes through. An app gets all of it from its server.
import type { DeliveryWay } from "@rivetjs/ui/delivery-picker";
import type { OrderNote, OrderWindow } from "@rivetjs/ui/order-tracker";

import beanie from "../../_assets/shop-beanie.jpg?image";
import lamp from "../../_assets/shop-lamp.jpg?image";
import mug from "../../_assets/shop-mug.jpg?image";
import runner from "../../_assets/shop-runner.jpg?image";
import shirt from "../../_assets/shop-shirt.jpg?image";
import tote from "../../_assets/shop-tote.jpg?image";

export interface Product {
  id: string;
  name: string;
  picture: string;
  price: number;
}

const KINDS = [
  { name: "Mug", picture: mug.src, prices: [900, 1200, 1400, 1600, 1800, 1900, 2400, 2900] },
  { name: "Beanie", picture: beanie.src, prices: [1500, 1800, 1900, 2200, 3000, 3400, 3900] },
  { name: "Tote", picture: tote.src, prices: [1200, 1900, 2500, 2800, 3500, 4200, 5900] },
  { name: "Shirt", picture: shirt.src, prices: [2900, 3200, 3500, 3900, 4500, 5400, 6500] },
  { name: "Lamp", picture: lamp.src, prices: [4900, 6900, 8900, 11900, 14900] },
  { name: "Runner", picture: runner.src, prices: [6900, 7900, 8900, 9900, 12900, 24000] },
];
export const PRODUCTS: Product[] = KINDS.flatMap(({ name, picture, prices }) =>
  prices.map((price, i) => ({ id: `${name.toLowerCase()}-${i + 1}`, name: `${name} No. ${i + 1}`, picture, price })),
).sort((a, b) => a.price - b.price);
export const product = (id: string): Product => PRODUCTS.find((each) => each.id === id)!;

/** The delivery is free from here on. */
export const GOAL = 12000;

export const WAYS: DeliveryWay[] = [
  {
    id: "door",
    label: "To the door",
    days: [
      { date: "2026-12-24", price: 990, full: ["08-12", "12-17"] },
      { date: "2026-12-25", price: 0, isClosed: true },
      { date: "2026-12-26", price: 690 },
      { date: "2026-12-27", price: 0, isClosed: true },
      { date: "2026-12-28", price: 490, full: ["08-12"] },
      { date: "2026-12-29", price: 290 },
      { date: "2026-12-30", price: 390 },
    ],
    options: [
      { id: "08-12", label: "8 to 12" },
      { id: "12-17", label: "12 to 17" },
      { id: "18-21", label: "18 to 21", extra: 200 },
    ],
  },
  {
    id: "shop",
    label: "Pick up",
    days: ["2026-12-24", "2026-12-26", "2026-12-28", "2026-12-29", "2026-12-30"].map((date) => ({ date, price: 190 })),
    options: [
      { id: "corner", label: "Corner shop", detail: "4 min walk" },
      { id: "station", label: "Station", detail: "9 min walk" },
      { id: "post", label: "Post office", detail: "15 min walk" },
    ],
  },
];

export interface News {
  title: string;
  window: OrderWindow;
  /** After the window: "4 stops before you". */
  more?: string;
  note: OrderNote;
}

/** What the shop will have to say about an order, one after the other. The window gets narrower with every step. */
export function courseOf(date: string, option: string, isDoor: boolean): News[] {
  const [first, last] = isDoor ? option.split("-").map(Number) : [10, 18];
  const at = (hours: number, day = date) => Date.parse(`${day}T00:00:00+01:00`) + Math.round(hours * 60) * 60_000;
  const promised: OrderWindow = [at(first!), at(last!)];
  const middle = (first! + last!) / 2;
  const evening = "2026-12-23";
  return [
    { title: "Packing your order", window: promised, note: { time: at(20.5, evening), text: "Order 4417 received" } },
    { title: "Packed", window: promised, note: { time: at(21.2, evening), text: "Packed in one parcel" } },
    { title: "On the way", window: [at(middle - 1.25), at(middle + 1.25)], note: { time: at(6.75), text: "Left the warehouse" } },
    {
      title: "Nearby",
      window: [at(middle - 0.25), at(middle + 0.5)],
      more: isDoor ? "4 stops before you" : "still in the van",
      note: { time: at(middle - 0.75), text: "In the van with Jonas" },
    },
    {
      title: isDoor ? "At your door" : "Ready for you",
      window: [at(middle + 0.1), at(middle + 0.1)],
      more: isDoor ? "handed over" : "bring your name",
      note: { time: at(middle + 0.1), text: isDoor ? "Handed over" : "Waits behind the counter" },
    },
  ];
}
