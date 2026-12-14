export const NOTE_LENGTH_LIMIT = 10000;

export function parseNote(body) {
  return body.split(/\r?\n/).map((line, index) => {
    const heading = /^(#{1,4})\s+(.+)$/.exec(line);
    if (heading) return { type: "heading", index, level: heading[1].length + 1, text: heading[2] };

    const checklist = /^\s*[-*]\s+\[([ xX])\](?:\s+(.*))?$/.exec(line);
    if (checklist) {
      return { type: "checklist", index, checked: checklist[1] !== " ", text: checklist[2] ?? "" };
    }

    const bullet = /^\s*[-*]\s+(.+)$/.exec(line);
    if (bullet) return { type: "bullet", index, text: bullet[1] };

    const quote = /^>\s?(.*)$/.exec(line);
    if (quote) return { type: "quote", index, text: quote[1] };

    return { type: line.trim() ? "text" : "blank", index, text: line };
  });
}

export function setChecklistItem(body, index, checked) {
  const lines = body.split(/\r?\n/);
  lines[index] = lines[index].replace(
    /^(\s*[-*]\s+\[)[ xX](\])/,
    (_, opening, closing) => opening + (checked ? "x" : " ") + closing
  );
  return lines.join("\n");
}
