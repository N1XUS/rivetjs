import { ApprovalCard } from "@rivetjs/ui/approval-card";
import type { ApprovalQuestion } from "@rivetjs/ui/approval-card";
import { Chip } from "@rivetjs/ui/chip";

export const head = { title: "ApprovalCard: Custom option" };

// #region demo
const QUESTIONS: ApprovalQuestion[] = [
  {
    id: "plan",
    title: "Where should the project run?",
    options: [
      { value: "solo", label: "One small server", description: "$6 a month" },
      { value: "team", label: "Two servers and a spare", description: "$24 a month" },
      { value: "own", label: "Your own machine", description: "You look after the updates" },
    ],
  },
];

function HostingQuestion() {
  return (
    <ApprovalCard.Root id="plan" class="max-w-sm" questions={QUESTIONS} onSubmit={(answers) => console.log(answers)}>
      <ApprovalCard.Body>
        <ApprovalCard.Questions>
          {(question) => (
            <ApprovalCard.Question question={question()}>
              <ApprovalCard.QuestionHeader />
              <ApprovalCard.Options>
                {(option) => (
                  <ApprovalCard.Option option={option()}>
                    {({ defaultChildren }) => (
                      <>
                        {defaultChildren()}
                        {option().value === "team" && (
                          <Chip color="accent" size="sm" variant="soft">
                            Recommended
                          </Chip>
                        )}
                      </>
                    )}
                  </ApprovalCard.Option>
                )}
              </ApprovalCard.Options>
            </ApprovalCard.Question>
          )}
        </ApprovalCard.Questions>
        <ApprovalCard.Footer />
      </ApprovalCard.Body>
      <ApprovalCard.Result />
    </ApprovalCard.Root>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <HostingQuestion />
    </div>
  );
}
