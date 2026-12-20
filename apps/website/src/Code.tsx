const typeTokens = String.raw`\b(?:string|number|boolean|unknown|any|never|void|bigint|symbol)\b(?:\[\])*|\b[A-Z][\w$]*<[^<>]+>(?:\[\])*`;
const tokens = new RegExp(
  String.raw`(\/\/.*|"[^"]*"|\b(?:const|return|type|typeof)\b|(?<=\btype )[A-Z][\w$]*|${typeTokens}|\b[0-9]+\b|[$\w]+(?=\()|[<>&])`,
  "g",
);
const isType = new RegExp(`^(?:${typeTokens})$`);

export function highlight(line: string) {
  const parts = line.split(tokens);
  return parts.map((token, i) => {
    if (i % 2 === 0) return token;
    const typeAlias =
      parts[i - 2] === "type" && parts[i - 1] === " " && /^[A-Z][\w$]*$/.test(token);
    if (isType.test(token) || typeAlias) {
      return (
        <span className="cb-code-type" key={i}>
          {token}
        </span>
      );
    }
    const Tag =
      token.startsWith('"') || token.startsWith("//")
        ? "em"
        : /^(const|type|return|typeof)$/.test(token)
          ? "i"
          : /^\d/.test(token)
            ? "b"
            : "u";
    return <Tag key={i}>{token}</Tag>;
  });
}

export function Code({
  file,
  source,
  selected,
}: {
  file?: string;
  source: string;
  selected?: number;
}) {
  return (
    <div className={selected === undefined ? "cb-code" : "cb-code cb-focused"}>
      {file && (
        <div className="cb-codehead">
          <b>{file.endsWith("tsx") ? "TSX" : "TS"}</b>
          {file}
        </div>
      )}
      <pre aria-label={file}>
        {source.split("\n").map((line, i) =>
          selected === undefined ? (
            <span key={i} className="cb-source-line" data-line={i + 1}>
              {highlight(line)}
            </span>
          ) : (
            <span
              key={i}
              className={i === selected ? "cb-codeline cb-lit" : "cb-codeline"}
              aria-current={i === selected ? "true" : undefined}
            >
              {highlight(line)}
            </span>
          ),
        )}
      </pre>
    </div>
  );
}
