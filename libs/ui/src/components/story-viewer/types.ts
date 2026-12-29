/** One picture of a story, or whatever `renderItem` draws in its place. */
export interface StoryItem {
  /** Address of the picture. Leave it out when `renderItem` draws the item. */
  src?: string;
  /** Describes the picture to screen readers. @default the text */
  alt?: string;
  /** One line at the bottom, over the picture. */
  text?: string;
  /** How long it stays, in milliseconds. A video stays as long as it is. @default 4200 */
  duration?: number;
}

/** Everything one person shows, with their name and face. */
export interface Story<T extends StoryItem = StoryItem> {
  /** Tells the stories apart and names them in callbacks. */
  id: string;
  /** Whose story it is, shown under the face. */
  name: string;
  /** Address of their face. Without one the first letter of the name stands there. */
  image?: string;
  /** The pictures of this person, first one first. */
  items: readonly T[];
  /** Everything of it was seen before: a thin grey ring. */
  isSeen?: boolean;
}
