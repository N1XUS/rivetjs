import { Icon } from "@rivetjs/kit/icon";
import { Navbar } from "@rivetjs/ui/navbar";
import { Hexagon } from "lucide";

export const head = { title: "Navbar: Hide on Scroll" };

// #region demo
export function HideOnScroll() {
  return (
    <div>
      <Navbar whenScrolled="hide">
        <Navbar.Trigger />
        <Navbar.Brand href="#top">
          <Icon icon={Hexagon} size={22} />
          <span>Northwind</span>
        </Navbar.Brand>
        <Navbar.Content>
          <Navbar.Item href="#stories" isCurrent>
            Stories
          </Navbar.Item>
          <Navbar.Item href="#about">About</Navbar.Item>
        </Navbar.Content>
      </Navbar>
      <main class="mx-auto max-w-prose space-y-4 p-6">
        {Array.from({ length: 40 }, (_, i) => (
          <p class="text-sm text-muted">Paragraph {i + 1}: scroll down to hide the bar, scroll up to bring it back.</p>
        ))}
      </main>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="min-h-dvh">
      <HideOnScroll />
    </div>
  );
}
