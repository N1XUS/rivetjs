// Port of HeroUI v3.2.6 `apps/docs/src/demos/en/accordion/render-function.tsx` (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Icon } from "@rivetjs/kit/icon";
import { ChevronDown } from "lucide";
import { Accordion } from "@rivetjs/ui/accordion";

export const head = { title: "Accordion: Render Function" };

// #region demo
const items = [
  {
    content:
      "Browse our products, add items to your cart, and proceed to checkout. You'll need to provide shipping and payment information to complete your purchase.",
    title: "How do I place an order?",
  },
  {
    content: "Yes, you can modify or cancel your order before it's shipped. Once your order is processed, you can't make changes.",
    title: "Can I modify or cancel my order?",
  },
  {
    content: "We accept all major credit cards, including Visa, Mastercard, and American Express.",
    title: "What payment methods do you accept?",
  },
  {
    content: "Shipping costs vary based on your location and the size of your order. We offer free shipping for orders over $50.",
    title: "How much does shipping cost?",
  },
  {
    content: "Yes, we ship to most countries. Check our shipping rates and policies for more information.",
    title: "Do you ship internationally?",
  },
  {
    content:
      "If you're not satisfied with your purchase, you can request a refund within 30 days of purchase. Contact our customer support team for assistance.",
    title: "How do I request a refund?",
  },
];

export function RenderFunction() {
  return (
    <Accordion class="w-full max-w-md" render={(props: Record<string, any>) => <div data-custom="accordion" {...props} />}>
      {items.map((item, index) => (
        <Accordion.Item render={(props: Record<string, any>) => <div data-custom="item" {...props} />}>
          <Accordion.Heading render={(props: Record<string, any>) => <div data-custom="heading" {...props} />}>
            <Accordion.Trigger render={(props: Record<string, any>) => <button data-custom="trigger" {...props} />}>
              {item.title}
              <Accordion.Indicator>
                <Icon icon={ChevronDown} />
              </Accordion.Indicator>
            </Accordion.Trigger>
          </Accordion.Heading>
          <Accordion.Panel render={(props: Record<string, any>) => <div data-custom="panel" {...props} />}>
            <Accordion.Body>{item.content}</Accordion.Body>
          </Accordion.Panel>
        </Accordion.Item>
      ))}
    </Accordion>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <RenderFunction />
    </div>
  );
}
