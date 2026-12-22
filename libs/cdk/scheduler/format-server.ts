// UTC clock labels repeat across dates. Keep only the last locale and at most
// one day's formatted minutes. No event or request data is retained.
let currentLocale: string | undefined;
let labels: string[] = [];

export function clockLabels(locale: string): string[] {
  if (locale !== currentLocale) {
    labels = [];
    currentLocale = locale;
  }
  return labels;
}

// A grid repeats the same handful of messages for every slot and chip. Cache only the
// template parts on the strings table. Values, including event titles, stay local.
const patterns = new WeakMap<object, Map<string, string[]>>();
export function formatLabel(table: object, template: string, vars: Record<string, string | number | boolean>): string {
  let messages = patterns.get(table);
  if (!messages) patterns.set(table, (messages = new Map()));
  let parts = messages.get(template);
  if (!parts) {
    if (messages.size >= 32) messages.clear();
    messages.set(template, (parts = template.split(/\{(\w+)\}/)));
  }
  let text = parts[0]!;
  for (let i = 1; i < parts.length; i += 2) {
    const key = parts[i]!;
    text += (key in vars ? String(vars[key]) : "{" + key + "}") + parts[i + 1]!;
  }
  return text;
}
