/**
 * Renders admin text where *words* are highlighted (gold italics by default) and line breaks are kept.
 * `accent` is the element used for highlighted words, e.g. "i" in the dish explorer caption.
 */
export const Rich = ({ text = "", accent: Accent = "span", accentClassName = "italic text-primary" }) =>
  text.split("\n").map((line, li) => (
    <span key={li}>
      {li > 0 && <br />}
      {line.split(/(\*[^*]+\*)/).map((part, pi) =>
        part.startsWith("*") && part.endsWith("*") && part.length > 2 ? (
          <Accent key={pi} className={Accent === "span" ? accentClassName : undefined}>
            {part.slice(1, -1)}
          </Accent>
        ) : (
          part
        )
      )}
    </span>
  ));
