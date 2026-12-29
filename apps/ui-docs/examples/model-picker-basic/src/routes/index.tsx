import { signal } from "@rivetjs/reactivity";
import { BorderBeam } from "@rivetjs/ui/border-beam";
import { ModelPicker } from "@rivetjs/ui/model-picker";
import { PromptInput } from "@rivetjs/ui/prompt-input";
import { Icon } from "@rivetjs/kit/icon";
import { Workflow } from "lucide";

export const head = { title: "ModelPicker: Usage" };

// #region demo
const models = [
  { id: "quick", name: "Quick", description: "Answers in about a second" },
  { id: "balanced", name: "Balanced", description: "For most work" },
  { id: "deep", name: "Deep", description: "For hard questions" },
];

function Basic() {
  const effort = signal("medium");
  const hasPlans = signal(false);
  return (
    <PromptInput class="max-w-md" onSubmit={() => {}}>
      <PromptInput.Shell>
        <BorderBeam look="line" palette={["#1f7bff", "#6a35ff", "#a92bff", "#ff3fb4", "#a92bff", "#6a35ff"]} isActive={effort() === "ultra"} />
        <PromptInput.Content>
          <PromptInput.TextArea aria-label="Message" placeholder="Plan a quiet weekend on Vis" />
        </PromptInput.Content>
        <PromptInput.Toolbar>
          <PromptInput.ToolbarStart>
            <ModelPicker models={models} defaultModel="balanced" effort={effort}>
              <ModelPicker.Trigger size="sm">
                <ModelPicker.Name />
                <ModelPicker.Level />
                <ModelPicker.Flag isShown={hasPlans()}>
                  <Icon icon={Workflow} size={16} />
                </ModelPicker.Flag>
                <ModelPicker.Indicator />
              </ModelPicker.Trigger>
              <ModelPicker.Popover placement="top start">
                <ModelPicker.List />
                <ModelPicker.Effort />
                <ModelPicker.Option label="Big tasks" description="Plans, then sends helpers" isSelected={hasPlans} />
              </ModelPicker.Popover>
            </ModelPicker>
          </PromptInput.ToolbarStart>
          <PromptInput.ToolbarEnd>
            <PromptInput.Send class="effort-light-fill" data-tone={effort()} />
          </PromptInput.ToolbarEnd>
        </PromptInput.Toolbar>
      </PromptInput.Shell>
    </PromptInput>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-end justify-center p-6 pt-96">
      <Basic />
    </div>
  );
}
