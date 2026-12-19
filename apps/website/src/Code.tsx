const tokens = /(\/\/.*|"[^"]*"|\b(?:const|return|type|typeof)\b|\b[0-9]+\b|[$\w]+(?=\()|[<>&])/g;
export function highlight(line: string) {
  return line.split(tokens).map((token, i) => {
    if (i % 2 === 0) return token;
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
  file: string;
  source: string;
  selected?: number;
}) {
  return (
    <div className={selected === undefined ? "cb-code" : "cb-code cb-focused"}>
      <div className="cb-codehead">
        <b>{file.endsWith("tsx") ? "TSX" : "TS"}</b>
        {file}
      </div>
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
