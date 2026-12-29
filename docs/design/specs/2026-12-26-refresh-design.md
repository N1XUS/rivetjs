# AI parts, refreshed

Mock: `.artifacts/ui-components/ai/` ("AI parts, now and new"), approved 2026-12-26. Existing components get the new side of it; no new component. Accepted before and kept: grouped messages, message flight of the text, letters of `StreamingText` / `Markdown`.

## Reuse

| Piece | Built on | Own part |
| --- | --- | --- |
| Files come, go, close up | `@rivetjs/cdk/list-motion/wrap` via `utils/wrap-motion.ts` | list with `items` (`utils/attachment-list.tsx`) |
| Files fly into the chat | `cdk/chat/message-flight` | pieces: `data-flight-piece` |
| Shadow at the edge | scroll-driven fade of `ScrollShadow` | same recipe as CSS on the row |
| Send ↔ stop | lucide arrow + square as lines of one icon | CSS transitions, no script |
| Status mark (runs, done, failed, asks, skipped) | `utils/run-mark.tsx` (from the work set), CSS only | — ; used by `ChatTool`, `AgentPlan`, `ApprovalCard`, `ChainOfThought` |
| A line that turns into another line | `StatusLine` (`swapText`, preset `status`: words both have stay, digits roll one way) | `utils/count-line.tsx`: only the number changes → only its digits move |
| Copy, tick | `utils/copy-feedback.tsx` | tick draws itself in CSS |
| Thumb hops | `utils/hop.ts` | `ChatMessageActions.Feedback` |
| Icons of sources fly | `glide` of `cdk/gestures` | `chat-source/sources-motion.ts`, loaded at the first press |
| Preview of a source | `Tooltip` (mouse, keyboard) | tap with a finger opens it |
| Folding | `Disclosure` | `utils/auto-fold.ts`, `isAutoFolding`; `ChatTool` folds with the answer |

## Uses

| # | Use | Code |
| --- | --- | --- |
| 1 | Files in a composer | `<PromptInput.Attachments items={files()}>{(file) => <ChatAttachment name={file.name} onRemove={…} />}</PromptInput.Attachments>` |
| 2 | The same files in the chat | `<ChatAttachmentGroup items={turn.files}>{(file) => <ChatAttachment name={file.name} />}</ChatAttachmentGroup>` |
| 3 | Large card with size | `<ChatAttachment layout="card" …/>` |
| 4 | "Did it help" | `<ChatMessageActions.Feedback value={vote} />` |
| 5 | A tool that asks | `<ChatTool state={state()} title={title()} detail={detail()} facts={[…]} isDestructive onApprove={…} onReject={…} />` |
| 6 | Another mark in a plan | `<AgentPlan.Item step={step} marker={({ status, defaultChildren }) => …} />` |
| 7 | Own answers | `<ApprovalCard.ApproveButton detail="always">Always allow</ApprovalCard.ApproveButton>` |

## Changes a person sees

| From → to | Stays | Leaves | Comes | Order, ms | Half way |
| --- | --- | --- | --- | --- | --- |
| File added | text, other files | — | grows in at the end, row scrolls to it | room 40, file 60 | `wrap` goes on from place and speed |
| File removed | other files | shrinks to .72, fades | — | neighbours after 40, 24 apart | same |
| Sent with files | — | remove buttons, at once | files fly to their places over the bubble; those out of view from the side | text and files together, out of view 60 | the flight follows the conversation |
| Send → stop | button | arrow head closes to a square | fill | 0, fill at the end | CSS transition turns back |
| Letters → end | text | caret fades | actions one by one, 30 apart | | — |
| Copy → copied | button | icon .7, 120 | tick draws itself, green | 60 | press again: again |
| Thumb pressed | its place | the other thumb | colour, fill, hop | 0 | press again brings the other back |
| Sources open | words | stack of icons | icons fly to their chips, chips fade in | 18 apart, chips 110 | glides turn round |
| Thinking: next step | steps before | arc closes | line grows, mark, words | 0, 110, 130 | — |
| Thinking done | line | steps, after 1300 | answer | | press opens again |
| Tool: asks → runs | mark, shared words | facts, buttons | count | mark, words, fold | — |
| Tool: runs → done | number | "of 214" | tick, green | | — |
| Command answered | tile | command, buttons | mark, words, Undo | | Undo returns all |
| Plan: failed → again | number | words, Retry | "of 12,480" | | — |

At rest nothing runs; the server draws every state complete, no entrance. Reduced motion: states change at once.

## Who writes the page

| Element | Text | Attributes, style | Own content | Missing |
| --- | --- | --- | --- | --- |
| files | app | `wrap` (inline, given back) | moves the same way | — |
| status line | `StatusLine` | component | app's content stays, no motion | skipped |
| mark | — | `data-status` by the component, look by CSS | replaces ours | — |
| source icons | app | `glide`, given back | clones fly | list only fades |
