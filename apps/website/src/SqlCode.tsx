const sqlTokens =
  /('(?:''|[^'])*'|\b(?:CREATE TABLE|PRIMARY KEY|FOREIGN KEY|REFERENCES|NOT NULL|INSERT INTO|VALUES|INTEGER|TEXT|\d+)\b)/g;

export function SqlCode({ file, source }: { file: string; source: string }) {
  return (
    <pre className="cb-sql" aria-label={file}>
      {source
        .trim()
        .split(sqlTokens)
        .map((token, index) => {
          if (index % 2 === 0) return token;
          if (/^['\d]/.test(token))
            return (
              <span key={index} className="cb-sql-value">
                {token}
              </span>
            );
          if (token === "INTEGER" || token === "TEXT") {
            return (
              <span key={index} className="cb-sql-type">
                {token}
              </span>
            );
          }
          return (
            <span key={index} className="cb-sql-keyword">
              {token}
            </span>
          );
        })}
    </pre>
  );
}
