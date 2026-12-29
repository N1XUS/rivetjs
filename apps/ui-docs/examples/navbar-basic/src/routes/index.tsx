import { Icon } from "@rivetjs/kit/icon";
import { Button } from "@rivetjs/ui/button";
import { Navbar } from "@rivetjs/ui/navbar";
import { Hexagon } from "lucide";

export const head = { title: "Navbar: Usage" };

// #region demo
export function Basic() {
  return (
    <Navbar>
      <Navbar.Trigger />
      <Navbar.Brand href="#top">
        <Icon icon={Hexagon} size={22} />
        <span>Northwind</span>
      </Navbar.Brand>
      <Navbar.Content>
        <Navbar.Item href="#features">Features</Navbar.Item>
        <Navbar.Item href="#pricing" isCurrent>
          Pricing
        </Navbar.Item>
        <Navbar.Item href="#customers">Customers</Navbar.Item>
      </Navbar.Content>
      <Navbar.Spacer />
      <Button size="sm" variant="ghost">
        Log in
      </Button>
      <Button size="sm">Sign up</Button>
    </Navbar>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="min-h-dvh">
      <Basic />
    </div>
  );
}
