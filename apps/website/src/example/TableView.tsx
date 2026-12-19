import { useState } from "react";
import type { tableView } from "./table";

type Props = { view: ReturnType<typeof tableView> };

export function Controls({ view }: Props) {
  const { customize, filterBy } = view.options;
  if (!customize && !filterBy) return null;
  return (
    <div className="cb-table-tools">
      {filterBy && (
        <label>
          {view.title(filterBy)}
          <select value={view.filter} onChange={(e) => view.setFilter(e.target.value)}>
            <option value="">All</option>
            {view.choices.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
      )}
      {customize && (
        <>
          <label>
            Rows per page
            <select
              value={view.pageSize}
              onChange={(e) => view.setPageSize(Number(e.target.value))}
            >
              {[...new Set([2, 3, 5, view.options.pageSize ?? 3])]
                .sort((a, b) => a - b)
                .map((n) => (
                  <option key={n}>{n}</option>
                ))}
            </select>
          </label>
          <button onClick={view.reset}>Reset</button>
          <div role="group" aria-label="Visible columns">
            {view.order.map((key) => (
              <button
                key={key}
                aria-pressed={view.columns.includes(key)}
                disabled={view.columns.length === 1 && view.columns[0] === key}
                onClick={() => view.toggleColumn(key)}
              >
                {view.title(key)}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function Columns({ view }: Props) {
  const [target, setTarget] = useState<string>();
  const draggable = !!view.options.customize;
  return (
    <thead>
      <tr>
        {view.columns.map((column, i) => (
          <th
            key={column}
            draggable={draggable}
            data-target={target === column}
            onDragStart={(e) => {
              e.dataTransfer.setData("application/x-cogs-column", column);
              e.dataTransfer.effectAllowed = "move";
            }}
            onDragOver={(e) => {
              if (!draggable || !e.dataTransfer.types.includes("application/x-cogs-column")) return;
              e.preventDefault();
              setTarget(column);
            }}
            onDragEnd={() => setTarget(undefined)}
            onDrop={(e) => {
              e.preventDefault();
              setTarget(undefined);
              if (draggable) view.move(e.dataTransfer.getData("application/x-cogs-column"), column);
            }}
            aria-sort={
              view.sortBy === column
                ? view.direction === "asc"
                  ? "ascending"
                  : "descending"
                : "none"
            }
          >
            <button onClick={() => view.sort(column)}>
              {view.title(column)}
              <span aria-hidden="true">
                {view.sortBy !== column ? "↕" : view.direction === "asc" ? "↑" : "↓"}
              </span>
            </button>
            {draggable && (
              <div>
                {([-1, 1] as const).map((offset) => (
                  <button
                    key={offset}
                    disabled={!view.columns[i + offset]}
                    aria-label={`Move ${view.title(column)} ${offset < 0 ? "left" : "right"}`}
                    onClick={() => view.move(column, view.columns[i + offset]!)}
                  >
                    {offset < 0 ? "←" : "→"}
                  </button>
                ))}
              </div>
            )}
          </th>
        ))}
      </tr>
    </thead>
  );
}

export function Rows({ view }: Props) {
  return (
    <tbody>
      {view.rows.map((row, index) => (
        <tr key={index}>
          {view.columns.map((key) => (
            <td key={key}>{view.options.format?.[key]?.(row[key]) ?? String(row[key] ?? "")}</td>
          ))}
        </tr>
      ))}
    </tbody>
  );
}

export function Pagination({ view }: Props) {
  if (!view.rows.length) return <span role="status">No matches</span>;
  return (
    <div className="cb-table-pages">
      <button disabled={!view.page} onClick={() => view.setPage(view.page - 1)}>
        Previous
      </button>
      <span aria-live="polite">
        Page {view.page + 1} of {view.pageCount}
      </span>
      <button
        disabled={view.page + 1 === view.pageCount}
        onClick={() => view.setPage(view.page + 1)}
      >
        Next
      </button>
    </div>
  );
}
