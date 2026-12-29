import { CopyButton } from "@rivetjs/ui/copy-button";

export const head = { title: "CopyButton: Sizes and variants" };

// #region demo
const SIZES = ["sm", "md", "lg"] as const;
const VARIANTS = ["primary", "secondary", "tertiary", "outline", "ghost"] as const;

function Sizes() {
  return (
    <div class="grid justify-items-center gap-6">
      <div class="flex flex-wrap items-center justify-center gap-3">
        {SIZES.map((size) => (
          <CopyButton size={size} variant="secondary" text="RVT-2048">
            Copy code
          </CopyButton>
        ))}
        {SIZES.map((size) => (
          <CopyButton size={size} variant="secondary" text="RVT-2048" aria-label="Copy code" />
        ))}
      </div>
      <div class="flex flex-wrap items-center justify-center gap-3">
        {VARIANTS.map((variant) => (
          <CopyButton variant={variant} text="RVT-2048">
            Copy code
          </CopyButton>
        ))}
      </div>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Sizes />
    </div>
  );
}
