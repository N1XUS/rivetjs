import { Icon } from "@rivetjs/kit/icon";
import { Navbar } from "@rivetjs/ui/navbar";
import { Hexagon } from "lucide";

export const head = { title: "Navbar: Compact" };

// #region demo
export function Compact() {
  return (
    <Navbar size="sm">
      <Navbar.Trigger />
      <Navbar.Brand href="#top">
        <Icon icon={Hexagon} size={22} />
        <span>Northwind</span>
      </Navbar.Brand>
      <Navbar.Content>
        <Navbar.Item href="#inbox" isCurrent>
          Inbox
        </Navbar.Item>
        <Navbar.Item href="#sent">Sent</Navbar.Item>
        <Navbar.Item href="#archive">Archive</Navbar.Item>
      </Navbar.Content>
    </Navbar>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="min-h-dvh">
      <Compact />
    </div>
  );
}
