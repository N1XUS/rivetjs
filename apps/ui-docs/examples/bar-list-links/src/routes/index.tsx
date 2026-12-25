import { Icon } from "@rivetjs/kit/icon";
import { BarList } from "@rivetjs/ui/bar-list";
import { Laptop, Smartphone, Tablet, Tv } from "lucide";

export const head = { title: "BarList: Links and icons" };

// #region demo
function Devices() {
  return (
    <BarList class="max-w-md" aria-label="Sessions by device" max={1} format={{ style: "percent" }}>
      <BarList.Item href="#phones" icon={<Icon icon={Smartphone} />} label="Phones" value={0.58} />
      <BarList.Item href="#computers" icon={<Icon icon={Laptop} />} label="Computers" value={0.33} />
      <BarList.Item href="#tablets" icon={<Icon icon={Tablet} />} label="Tablets" value={0.07} />
      <BarList.Item href="#tvs" icon={<Icon icon={Tv} />} label="TVs" value={0.02} />
    </BarList>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Devices />
    </div>
  );
}
