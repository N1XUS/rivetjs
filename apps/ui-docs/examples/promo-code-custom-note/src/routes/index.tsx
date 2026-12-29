import { Link } from "@rivetjs/ui/link";
import { PromoCode } from "@rivetjs/ui/promo-code";

export const head = { title: "PromoCode: Custom Note" };

// #region demo
export function CustomNote() {
  return (
    <PromoCode class="w-full max-w-sm" onApply={(code) => ({ status: "refused", reason: `${code} needs a student account.` })}>
      <PromoCode.Field>
        <PromoCode.Pill />
        <PromoCode.Note>
          {(note) => (
            <>
              {note.defaultChildren()}
              {note.kind() === "refused" && (
                <>
                  {" "}
                  <Link href="#terms">Read the terms</Link>
                </>
              )}
            </>
          )}
        </PromoCode.Note>
      </PromoCode.Field>
    </PromoCode>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <CustomNote />
    </div>
  );
}
