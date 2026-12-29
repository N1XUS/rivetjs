import { Icon } from "@rivetjs/kit/icon";
import { Navbar } from "@rivetjs/ui/navbar";
import { Hexagon } from "lucide";

export const head = { title: "Navbar: Positioning" };

// #region demo
const BARS = [
  { name: "static", position: "static", variant: "plain" },
  { name: "floating", position: "sticky", variant: "cards" },
  { name: "sticky", position: "sticky", variant: "plain" },
] as const;

export function Positioning() {
  return (
    <div class="flex flex-col gap-6 py-6">
      {BARS.map((bar) => (
        <Navbar position={bar.position} variant={bar.variant}>
          <Navbar.Trigger />
          <Navbar.Brand href={`#${bar.name}`}>
            <Icon icon={Hexagon} size={20} />
            <span class="capitalize">{bar.name}</span>
          </Navbar.Brand>
          <Navbar.Spacer />
          <Navbar.Content aria-label={`${bar.name} bar`}>
            <Navbar.Item href={`#${bar.name}-a`}>Docs</Navbar.Item>
            <Navbar.Item href={`#${bar.name}-b`}>Blog</Navbar.Item>
          </Navbar.Content>
        </Navbar>
      ))}
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="min-h-dvh">
      <Positioning />
    </div>
  );
}
