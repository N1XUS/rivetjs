import { Icon } from "@rivetjs/kit/icon";
import { Navbar } from "@rivetjs/ui/navbar";
import { ArrowUpRight, Hexagon } from "lucide";

export const head = { title: "Navbar: External Links and Force Reload" };

// #region demo
export function ExternalLinks() {
  return (
    <Navbar>
      <Navbar.Trigger />
      <Navbar.Brand href="#">
        <Icon icon={Hexagon} size={16} />
        <span>Northwind</span>
      </Navbar.Brand>
      <Navbar.Content>
        <Navbar.Item href="#home" isCurrent>
          Home
        </Navbar.Item>
        <Navbar.Item href="https://example.com/status">
          <span class="inline-flex items-center gap-1">
            Status
            <Icon icon={ArrowUpRight} size={14} />
          </span>
        </Navbar.Item>
        <Navbar.Item href="/legacy-admin" forceReload>
          Legacy admin
        </Navbar.Item>
      </Navbar.Content>
    </Navbar>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="min-h-dvh">
      <ExternalLinks />
    </div>
  );
}
