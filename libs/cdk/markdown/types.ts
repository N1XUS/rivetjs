/** One piece of a line, such as a run of text, a bold part or a link. */
export type MarkdownInline =
  | {
      type: "text";
      /** The words as they are shown, without Markdown marks. */
      value: string;
    }
  | {
      type: "strong";
      /** What stands between the two marks. */
      children: MarkdownInline[];
    }
  | {
      type: "em";
      /** What stands between the two marks. */
      children: MarkdownInline[];
    }
  | {
      type: "del";
      /** What stands between the two marks. */
      children: MarkdownInline[];
    }
  | {
      type: "code";
      /** The code as it was written, never read as Markdown. */
      value: string;
    }
  | {
      type: "link";
      /** Where the link goes, already checked by `safeUrl`. */
      href: string;
      /** The words in quotes after the address, for a tooltip. */
      title?: string;
      /** What the link shows, which can be formatted too. */
      children: MarkdownInline[];
    }
  | {
      type: "image";
      /** Where the image comes from, already checked by `safeUrl`. */
      src: string;
      /** Says what the image shows, as plain text. */
      alt: string;
      /** The words in quotes after the address, for a tooltip. */
      title?: string;
    }
  | { type: "br" };

/** How the cells of a table column are aligned, `null` when the source does not say. */
export type MarkdownAlign = "left" | "center" | "right" | null;

/** One entry of a list, with the blocks that stand in it. */
export interface MarkdownListItem {
  /** `true` or `false` for a task (`[x]` or `[ ]`), `undefined` for any other entry. */
  checked?: boolean;
  /** The blocks of this entry, such as its text and a list inside it. */
  children: MarkdownBlock[];
}

/** One block of a document, such as a heading, a paragraph or a table. */
export type MarkdownBlock =
  | {
      type: "heading";
      /** From 1 for the title of a page down to 6. */
      level: 1 | 2 | 3 | 4 | 5 | 6;
      /** The words of the heading, which can be formatted. */
      children: MarkdownInline[];
    }
  | {
      type: "paragraph";
      /** The words of the paragraph, with `br` for its hard breaks. */
      children: MarkdownInline[];
    }
  | {
      type: "code";
      /** The language after the opening fence in small letters, or empty. */
      lang: string;
      /** The code between the fences, without the indent of the fence. */
      value: string;
      /** `false` while the closing fence is missing, as in an answer that still arrives. */
      closed: boolean;
    }
  | {
      type: "blockquote";
      /** The blocks inside the quote, which can hold quotes again. */
      children: MarkdownBlock[];
    }
  | {
      type: "list";
      /** Whether the entries are numbered instead of marked with bullets. */
      ordered: boolean;
      /** The number of the first entry, 1 for a list with bullets. */
      start: number;
      /** Whether the entries follow each other without empty lines, so that their text needs no paragraph. */
      tight: boolean;
      /** The entries in the order of the source. */
      items: MarkdownListItem[];
    }
  | {
      type: "table";
      /** How each column is aligned, from the line below the head. */
      align: MarkdownAlign[];
      /** The cells of the head, one per column. */
      head: MarkdownInline[][];
      /** The rows below the head, each with as many cells as the head. */
      rows: MarkdownInline[][][];
    }
  | { type: "hr" };
