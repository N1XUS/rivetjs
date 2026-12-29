import { Icon } from "@rivetjs/kit/icon";
import { Button } from "@rivetjs/ui/button";
import { Navbar } from "@rivetjs/ui/navbar";
import { Hexagon, Play, Share2 } from "lucide";

export const head = { title: "Navbar: Compact Density" };

// #region demo
export function CompactDensity() {
  return (
    <Navbar size="sm" height="2.75rem">
      <Navbar.Trigger />
      <Navbar.Brand href="#top">
        <Icon icon={Hexagon} size={22} />
        <span>Northwind</span>
      </Navbar.Brand>
      <Navbar.Separator />
      <Navbar.Content aria-label="Editor">
        <Navbar.Item href="#file">File</Navbar.Item>
        <Navbar.Item href="#edit">Edit</Navbar.Item>
        <Navbar.Item href="#view">View</Navbar.Item>
      </Navbar.Content>
      <Navbar.Spacer />
      <Button size="sm" variant="ghost" isIconOnly aria-label="Share">
        <Icon icon={Share2} size={14} />
      </Button>
      <Button size="sm" class="gap-1">
        <Icon icon={Play} size={14} />
        Run
      </Button>
    </Navbar>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="min-h-dvh">
      <CompactDensity />
    </div>
  );
}
