import { Icon } from "@rivetjs/kit/icon";
import { Dropdown } from "@rivetjs/ui/dropdown";
import { Label } from "@rivetjs/ui/label";
import { Navbar } from "@rivetjs/ui/navbar";
import { ChevronDown, Hexagon } from "lucide";

export const head = { title: "Navbar: With Dropdowns" };

// #region demo
export function WithDropdowns() {
  return (
    <Navbar>
      <Navbar.Trigger />
      <Navbar.Brand href="#top">
        <Icon icon={Hexagon} size={22} />
        <span>Northwind</span>
      </Navbar.Brand>
      <Navbar.Content>
        <Dropdown>
          <Navbar.Item closeMobileOnAction={false}>
            <span class="inline-flex items-center gap-1">
              Products
              <Icon icon={ChevronDown} size={14} />
            </span>
          </Navbar.Item>
          <Dropdown.Popover>
            <Dropdown.Menu aria-label="Products">
              <Dropdown.Item id="analytics" textValue="Analytics">
                <Label>Analytics</Label>
              </Dropdown.Item>
              <Dropdown.Item id="automation" textValue="Automation">
                <Label>Automation</Label>
              </Dropdown.Item>
              <Dropdown.Item id="reports" textValue="Reports">
                <Label>Reports</Label>
              </Dropdown.Item>
            </Dropdown.Menu>
          </Dropdown.Popover>
        </Dropdown>
        <Navbar.Item href="#pricing">Pricing</Navbar.Item>
        <Navbar.Item href="#docs">Docs</Navbar.Item>
      </Navbar.Content>
    </Navbar>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="min-h-dvh">
      <WithDropdowns />
    </div>
  );
}
