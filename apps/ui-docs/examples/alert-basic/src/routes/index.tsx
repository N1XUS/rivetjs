// Port of HeroUI v3.2.6 `apps/docs/src/demos/en/alert/basic.tsx` (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Alert } from "@rivetjs/ui/alert";
import { Button } from "@rivetjs/ui/button";
import { CloseButton } from "@rivetjs/ui/close-button";
import { Spinner } from "@rivetjs/ui/spinner";

export const head = { title: "Alert: Usage" };

// #region demo
export function Basic() {
  return (
    <div class="grid w-full max-w-xl gap-4">
      {/* Default - General information */}
      <Alert>
        <Alert.Indicator />
        <Alert.Content>
          <Alert.Title>The trial ends on Friday</Alert.Title>
          <Alert.Description>Your data stays for 30 days after that.</Alert.Description>
        </Alert.Content>
      </Alert>

      {/* Accent - Important information with action */}
      <Alert status="accent">
        <Alert.Indicator />
        <Alert.Content>
          <Alert.Title>Version 4.2 is ready</Alert.Title>
          <Alert.Description>The page reloads once. Drafts are saved.</Alert.Description>
          <Button class="mt-2 sm:hidden" size="sm" variant="secondary">
            Reload
          </Button>
        </Alert.Content>
        <Button class="hidden sm:block" size="sm" variant="secondary">
          Reload
        </Button>
      </Alert>

      {/* Danger - Error with a way out */}
      <Alert status="danger">
        <Alert.Indicator />
        <Alert.Content>
          <Alert.Title>The printer does not answer</Alert.Title>
          <Alert.Description>Check that it is on and in the same network.</Alert.Description>
          <Button class="mt-2 sm:hidden" size="sm" variant="secondary">
            Try again
          </Button>
        </Alert.Content>
        <Button class="hidden sm:block" size="sm" variant="secondary">
          Try again
        </Button>
      </Alert>

      {/* Without description */}
      <Alert status="success">
        <Alert.Indicator />
        <Alert.Content>
          <Alert.Title>Profile saved</Alert.Title>
        </Alert.Content>
        <CloseButton />
      </Alert>

      {/* Custom indicator - Loading state */}
      <Alert status="accent">
        <Alert.Indicator>
          <Spinner size="sm" />
        </Alert.Indicator>
        <Alert.Content>
          <Alert.Title>Processing your request</Alert.Title>
          <Alert.Description>Keep this page open. It takes about a minute.</Alert.Description>
        </Alert.Content>
      </Alert>

      {/* Without close button */}
      <Alert status="warning">
        <Alert.Indicator />
        <Alert.Content>
          <Alert.Title>Scheduled maintenance</Alert.Title>
          <Alert.Description>Our services will be unavailable on Sunday, March 15th from 2:00 AM to 6:00 AM UTC for scheduled maintenance.</Alert.Description>
        </Alert.Content>
      </Alert>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <Basic />
    </div>
  );
}
