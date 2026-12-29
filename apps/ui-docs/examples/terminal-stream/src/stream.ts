/** Stands in for the body of a `fetch`: the bytes a server passes on from a command. */
export function openStream(): ReadableStream<Uint8Array> {
  const bytes = new TextEncoder();
  const parts = [
    "Reading package.json\r\n",
    ...Array.from({ length: 20 }, (_, i) => `Fetching ${i * 5 + 5}%\r`),
    "Fetched 148 packages\r\n",
    "\x1b[33mold\x1b[0m  left-pad 0.0.3, take 1.3.0\r\n",
    "\x1b[32mok\x1b[0m   date-text 2.1.0\r\n",
    "\x1b[32mok\x1b[0m   price-list 5.0.2\r\n",
    "\x1b[1m148 packages\x1b[0m in 2.4 s\r\n",
  ];
  let timer: ReturnType<typeof setTimeout>;
  return new ReadableStream({
    start(controller) {
      const next = () => {
        const part = parts.shift();
        if (part === undefined) return controller.close();
        controller.enqueue(bytes.encode(part));
        timer = setTimeout(next, part.endsWith("\r") ? 60 : 280);
      };
      next();
    },
    cancel: () => clearTimeout(timer),
  });
}
