import { I18nProvider } from "@rivetjs/cdk/i18n-provider";
import { Card } from "@rivetjs/ui/card";
import { PriceRange } from "@rivetjs/ui/price-range";

export const head = { title: "PriceRange: In Ukrainian, with hryvnia" };

// #region demo
// In kopiykas: 45000 is 450 ₴.
const PRICES = [
  45000, 52000, 58000, 69000, 74000, 79000, 85000, 89000, 89000, 95000, 99000, 110000, 120000, 125000, 149000, 180000, 210000, 240000, 290000, 350000, 480000,
];
const plural = new Intl.PluralRules("uk");
const WORDS: Partial<Record<Intl.LDMLPluralRule, string>> = { one: "товар", few: "товари", many: "товарів" };

export function Prices() {
  return (
    <I18nProvider locale="uk-UA">
      <Card class="w-full max-w-md gap-4" lang="uk">
        <PriceRange
          values={PRICES}
          max={400000}
          step={5000}
          currency="UAH"
          labels={{
            from: "Найнижча ціна",
            to: "Найвища ціна",
            any: "Будь-яка ціна",
            open: (max) => `${max}+`,
            show: (count) => `Показати ${count} ${WORDS[plural.select(count)] ?? "товару"}`,
            empty: "Нічого немає. Показати найближче",
            noLowerLimit: "Без нижньої межі",
            noUpperLimit: "Без верхньої межі",
          }}
        >
          <PriceRange.Fields />
          <PriceRange.Graph />
          <PriceRange.Action />
        </PriceRange>
      </Card>
    </I18nProvider>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Prices />
    </div>
  );
}
