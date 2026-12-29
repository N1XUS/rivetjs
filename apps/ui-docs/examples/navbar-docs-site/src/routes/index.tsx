import { Icon } from "@rivetjs/kit/icon";
import { Button } from "@rivetjs/ui/button";
import { Chip } from "@rivetjs/ui/chip";
import { Kbd } from "@rivetjs/ui/kbd";
import { Navbar } from "@rivetjs/ui/navbar";
import { BookOpen, Moon, Search } from "lucide";

export const head = { title: "Navbar: Docs Site" };

// #region demo
export function DocsSite() {
  return (
    <Navbar maxWidth="xl">
      <Navbar.Trigger />
      <Navbar.Brand href="#top">
        <Icon icon={BookOpen} size={20} />
        <span>Fieldnotes</span>
        <Chip size="sm" variant="soft">
          v2.4
        </Chip>
      </Navbar.Brand>
      <Navbar.Separator />
      <Navbar.Content aria-label="Documentation">
        <Navbar.Item href="#guides" isCurrent>
          Guides
        </Navbar.Item>
        <Navbar.Item href="#api">API</Navbar.Item>
        <Navbar.Item href="#examples">Examples</Navbar.Item>
        <Navbar.Item href="#changelog">Changelog</Navbar.Item>
      </Navbar.Content>
      <Navbar.Spacer />
      <Button variant="secondary" size="sm" aria-label="Search" class="gap-2">
        <Icon icon={Search} size={14} />
        <span class="max-md:hidden">Search</span>
        <Kbd class="max-md:hidden">K</Kbd>
      </Button>
      <Button variant="ghost" size="sm" isIconOnly aria-label="Toggle theme">
        <Icon icon={Moon} size={16} />
      </Button>
    </Navbar>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="min-h-dvh">
      <DocsSite />
    </div>
  );
}
