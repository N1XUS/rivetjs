import { Icon } from "@rivetjs/kit/icon";
import { Navbar } from "@rivetjs/ui/navbar";
import { Coffee } from "lucide";

export const head = { title: "Navbar: Your own look" };

// #region demo
// Colours of the theme, for everything inside. `contents` keeps the bar at the top of the page while it scrolls.
const ON_ACCENT = [
  "contents text-foreground",
  "[--background:var(--accent)] [--overlay:var(--accent)] [--foreground:var(--accent-foreground)]",
  "[--default-on-surface:color-mix(in_oklab,var(--accent-foreground)_18%,transparent)]",
];

export function CafeBar() {
  return (
    <div class={ON_ACCENT.join(" ")}>
      <Navbar height="72px" maxWidth="lg">
        <Navbar.Trigger />
        <Navbar.Brand href="#top" class="text-lg">
          <Icon icon={Coffee} size={24} class="text-current" />
          <span>Corner Roast</span>
        </Navbar.Brand>
        <Navbar.Spacer />
        <Navbar.Content>
          <Navbar.Item id="ncs-menu" href="#menu" isCurrent class="rounded-full px-4">
            Menu
          </Navbar.Item>
          <Navbar.Item href="#beans" class="rounded-full px-4">
            Beans
          </Navbar.Item>
          <Navbar.Item href="#visit" class="rounded-full px-4">
            Visit
          </Navbar.Item>
        </Navbar.Content>
      </Navbar>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="min-h-dvh">
      <CafeBar />
    </div>
  );
}
