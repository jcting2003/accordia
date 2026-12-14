import { Fragment, useId, useRef, useState } from "react";
import { NOTE_LENGTH_LIMIT, parseNote, setChecklistItem } from "./noteFormatting";

const blockTools = [
  { label: "Heading", marker: "## " },
  { label: "Bullets", marker: "- " },
  { label: "Checklist", marker: "- [ ] " },
  { label: "Quote", marker: "> " },
];

function inlineText(text) {
  return text.split(/(\*\*[^*\n]+\*\*|\*[^*\n]+\*)/g).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return <em key={index}>{part.slice(1, -1)}</em>;
    }
    return part;
  });
}

function groupBlocks(lines) {
  const blocks = [];

  for (const line of lines) {
    if (line.type === "blank") continue;

    const previous = blocks.at(-1);
    const canGroup = ["checklist", "bullet", "text", "quote"].includes(line.type);
    if (canGroup && previous?.type === line.type && previous.lines.at(-1).index + 1 === line.index) {
      previous.lines.push(line);
    } else {
      blocks.push({ type: line.type, lines: [line] });
    }
  }

  return blocks;
}

export default function NoteBodyEditor({ value, onChange }) {
  const field = useRef(null);
  const id = useId();
  const [preview, setPreview] = useState(false);
  const [formatError, setFormatError] = useState("");
  const lines = parseNote(value);
  const headings = lines.filter((line) => line.type === "heading");
  const checklist = lines.filter((line) => line.type === "checklist");
  const checked = checklist.filter((line) => line.checked).length;

  function applyFormat(next, start, end) {
    if (next.length > NOTE_LENGTH_LIMIT) {
      setFormatError("This change would exceed the 10,000-character note limit.");
      return;
    }

    setFormatError("");
    onChange(next);
    requestAnimationFrame(() => {
      field.current?.focus();
      field.current?.setSelectionRange(start, end);
    });
  }

  function wrapSelection(marker, placeholder) {
    const { selectionStart, selectionEnd } = field.current;
    const selected = value.slice(selectionStart, selectionEnd) || placeholder;
    const next = value.slice(0, selectionStart) + marker + selected + marker + value.slice(selectionEnd);
    const start = selectionStart + marker.length;
    applyFormat(next, start, start + selected.length);
  }

  function prefixLines(marker) {
    const { selectionStart, selectionEnd } = field.current;
    const preceding = value.slice(0, selectionStart);
    const start = preceding.lastIndexOf("\n") + 1;
    if (selectionStart === selectionEnd) {
      const next = value.slice(0, start) + marker + value.slice(start);
      const cursor = selectionStart + marker.length;
      applyFormat(next, cursor, cursor);
      return;
    }

    const selected = value.slice(start, selectionEnd);
    const trailingNewline = selected.endsWith("\n") ? "\n" : "";
    const content = trailingNewline ? selected.slice(0, -1) : selected;
    const replacement = content.split("\n").map((line) => marker + line).join("\n") + trailingNewline;
    const next = value.slice(0, start) + replacement + value.slice(selectionEnd);
    applyFormat(next, start + marker.length, start + replacement.length);
  }

  return (
    <div className="note-content">
      <div className="writing-tools">
        <div className="writing-tools-group" role="group" aria-label="Note view">
          <button type="button" aria-pressed={!preview} onClick={() => setPreview(false)}>Write</button>
          <button type="button" aria-pressed={preview} onClick={() => setPreview(true)}>Preview</button>
        </div>
        {!preview && (
          <div className="writing-tools-group" role="group" aria-label="Formatting">
            {blockTools.map(({ label, marker }) => (
              <button key={label} type="button" onClick={() => prefixLines(marker)}>{label}</button>
            ))}
            <button type="button" onClick={() => wrapSelection("**", "Bold text")}>Bold</button>
            <button type="button" onClick={() => wrapSelection("*", "Italic text")}>Italic</button>
          </div>
        )}
      </div>

      {!preview ? (
        <>
          <label className="sr-only" htmlFor={id + "-body"}>Note</label>
          <textarea
            ref={field}
            id={id + "-body"}
            placeholder="Start writing…"
            rows={14}
            maxLength={NOTE_LENGTH_LIMIT}
            value={value}
            onChange={(event) => {
              setFormatError("");
              onChange(event.target.value);
            }}
          />
          {formatError && <p className="error" role="alert">{formatError}</p>}
        </>
      ) : (
        <div className="writing-preview">
          {headings.length > 0 && (
            <nav className="writing-outline" aria-label="On this page">
              <strong>On this page</strong>
              {headings.map((line) => (
                <button type="button" key={line.index} onClick={() => {
                  const heading = document.getElementById(id + "-heading-" + line.index);
                  heading?.focus();
                }}>
                  {line.text}
                </button>
              ))}
            </nav>
          )}
          {checklist.length > 0 && (
            <p className="preview-progress" role="status">{checked} of {checklist.length} checked</p>
          )}
          {!value.trim() && <p className="preview-empty">Your note preview will appear here.</p>}

          {groupBlocks(lines).map(({ type, lines: items }) => {
            const first = items[0];

            if (type === "heading") {
              const Heading = "h" + first.level;
              return <Heading key={first.index} id={id + "-heading-" + first.index} tabIndex={-1}>
                {inlineText(first.text)}
              </Heading>;
            }
            if (type === "checklist") {
              return <ul className="preview-checklist" key={first.index}>
                {items.map((line) => (
                  <li key={line.index}>
                    <label>
                      <input
                        type="checkbox"
                        checked={line.checked}
                        onChange={(event) => onChange(setChecklistItem(value, line.index, event.target.checked))}
                      />
                      <span>{line.text ? inlineText(line.text) : "Checklist item"}</span>
                    </label>
                  </li>
                ))}
              </ul>;
            }
            if (type === "bullet") {
              return <ul className="preview-bullets" key={first.index}>
                {items.map((line) => <li key={line.index}>{inlineText(line.text)}</li>)}
              </ul>;
            }

            const Block = type === "quote" ? "blockquote" : "p";
            return <Block key={first.index}>
              {items.map((line, position) => (
                <Fragment key={line.index}>{position > 0 && <br />}{inlineText(line.text)}</Fragment>
              ))}
            </Block>;
          })}
        </div>
      )}
    </div>
  );
}
