/** Calls `use` before the first paint in which `find` has something. An app may render a task later than it was told. */
export function whenThere(
  find: () => HTMLElement | null,
  use: (element: HTMLElement) => void,
  frames = 12,
): void {
  const found = find();
  if (found) use(found);
  else if (frames) requestAnimationFrame(() => whenThere(find, use, frames - 1));
}

/**
 * Remembers a message, to find it again. An app may build its list anew for a reaction: then it is the message in the same place
 * with the same text.
 */
export function rememberPlace(message: HTMLElement, content: HTMLElement): () => HTMLElement {
  /** Lists all messages of the page, in their order. */
  const listMessages = (): NodeListOf<HTMLElement> =>
    message.ownerDocument.querySelectorAll("[data-swipe-reply]");
  const index = [...listMessages()].indexOf(message);
  const text = textOf(content);
  return () => {
    if (message.isConnected) return message;
    const other = listMessages()[index];
    const otherContent = other?.querySelector("[data-reply-content]");
    return otherContent && textOf(otherContent) === text ? other! : message;
  };
}

/** Reads the text of a message without the reactions on it: a number there is not what somebody wrote. */
function textOf(content: Element): string {
  const shown = NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT;
  const walker = content.ownerDocument.createTreeWalker(content, shown, (node) => {
    if (!(node instanceof Element)) return NodeFilter.FILTER_ACCEPT;
    const isReaction = node.matches("[data-reaction-badge], [data-reaction-count]");
    return isReaction ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP;
  });
  let text = "";
  while (walker.nextNode()) text += walker.currentNode.nodeValue;
  return text;
}
