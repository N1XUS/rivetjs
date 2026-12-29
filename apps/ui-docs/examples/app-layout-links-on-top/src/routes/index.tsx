import { Icon } from "@rivetjs/kit/icon";
import { AppLayout } from "@rivetjs/ui/app-layout";
import { Navbar } from "@rivetjs/ui/navbar";
import { Sidebar } from "@rivetjs/ui/sidebar";
import { Wheat } from "lucide";

export const head = { title: "AppLayout: Links on top" };

const PRODUCTS = ["Ovens", "Mixers", "Proofing cabinets"];
const PAGES = ["Pricing", "Customers", "Recipes", "Service", "Journal", "Contact"];

function Links() {
  return (
    <Sidebar>
      <Sidebar.Content>
        <Sidebar.Menu>
          <Sidebar.MenuItem>
            <Sidebar.MenuButton href="#" isCurrent>
              <span>Home</span>
            </Sidebar.MenuButton>
          </Sidebar.MenuItem>
          <Sidebar.MenuItem>
            <Sidebar.MenuTrigger id="app-layout-links-on-top-products">
              <span>Products</span>
              <Sidebar.MenuIndicator />
            </Sidebar.MenuTrigger>
            <Sidebar.MenuSub>
              {PRODUCTS.map((name) => (
                <Sidebar.MenuSubItem>
                  <Sidebar.MenuSubButton href="#">{name}</Sidebar.MenuSubButton>
                </Sidebar.MenuSubItem>
              ))}
            </Sidebar.MenuSub>
          </Sidebar.MenuItem>
          {PAGES.map((name) => (
            <Sidebar.MenuItem>
              <Sidebar.MenuButton href="#">
                <span>{name}</span>
              </Sidebar.MenuButton>
            </Sidebar.MenuItem>
          ))}
        </Sidebar.Menu>
      </Sidebar.Content>
    </Sidebar>
  );
}

// #region demo
export function AppLayoutLinksOnTop() {
  return (
    <AppLayout id="app-layout-links-on-top" links="top">
      <Navbar>
        <Sidebar.Trigger />
        <Navbar.Brand>
          <Icon icon={Wheat} size={16} />
          <span>Stoneground</span>
        </Navbar.Brand>
      </Navbar>
      <Links />
      <AppLayout.Page>
        <div class="flex max-w-xl flex-col gap-3 p-6">
          <h1 class="text-2xl font-semibold text-balance">Ovens for bakeries that start at four</h1>
          <p class="text-muted">Deck ovens, mixers and proofing cabinets, installed and serviced by the people who build them.</p>
        </div>
      </AppLayout.Page>
    </AppLayout>
  );
}
// #endregion

export default function Demo() {
  return <AppLayoutLinksOnTop />;
}
