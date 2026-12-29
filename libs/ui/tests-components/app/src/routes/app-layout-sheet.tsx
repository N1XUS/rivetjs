// AppLayout in a frame in the middle of a page (`#sheet`, `contained`): history of a chat in a menu that can be pulled, an aside. Its
// panels stay in the frame, whose own width says whether they lie beside the page or over it.
import { AppLayout } from "@rivetjs/ui/app-layout";
import { Aside } from "@rivetjs/ui/aside";
import { Navbar } from "@rivetjs/ui/navbar";
import { Sidebar } from "@rivetjs/ui/sidebar";

export default function AppLayoutSheetStory() {
  return (
    <AppLayout id="sheet" contained class="mx-auto my-8 h-[480px] max-w-5xl">
      <Navbar id="sheet-bar">
        <Sidebar.Trigger id="sheet-menu-trigger" />
        <Navbar.Spacer />
        <Aside.Trigger id="sheet-aside-trigger" />
      </Navbar>
      <Sidebar id="sheet-menu" resizable>
        <Sidebar.Content>Conversation history</Sidebar.Content>
      </Sidebar>
      <AppLayout.Page id="sheet-page">
        <button id="sheet-page-button">In the page</button>
        <p id="sheet-tall" class="h-[600px]">
          Main content
        </p>
        <p class="min-h-[600px]">More content</p>
      </AppLayout.Page>
      <Aside id="sheet-aside">
        <button id="sheet-action">Panel action</button>
      </Aside>
    </AppLayout>
  );
}
