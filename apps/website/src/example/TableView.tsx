import { useState, type ReactNode } from "react";
import { Icon } from "../Icons";
import type { TableState, TableOptions } from "./plugin";

type Props = {
  state: TableState;
  label: string;
  update: (changes?: TableState) => void;
  sort: (key: string) => void;
  toggle: (key: string) => void;
  move: (key: string, to: string) => void;
  options: TableOptions;
  order: string[];
  columns: string[];
  choices: string[];
  count: number;
  page: number;
  pages: number;
  children: ReactNode;
};

export function TableView({
  label,
  update,
  sort,
  toggle,
  move,
  state,
  options,
  order,
  columns,
  choices,
  count,
  page,
  pages,
  children,
}: Props) {
  const [target, setTarget] = useState<string>();
  const { customize, filterBy } = options;
  const { sortBy, descending, pageSize = options.pageSize } = state;
  const title = (key: string) =>
    options.labels?.[key] ?? key.charAt(0).toUpperCase() + key.slice(1);

  return (
    <>
      <div className="cb-table-search">
        <Icon name="search" size={18} />
        <input
          type="search"
          aria-label="Search table"
          placeholder="Search rows"
          value={state.query ?? ""}
          onChange={(e) => update({ query: e.target.value })}
        />
        <span>
          {count} {count === 1 ? "row" : "rows"}
        </span>
      </div>
      {(customize || filterBy) && (
        <div className="cb-table-tools">
          {filterBy && (
            <label>
              {title(filterBy)}
              <select
                value={state.filter ?? ""}
                onChange={(e) => update({ filter: e.target.value })}
              >
                <option value="">All</option>
                {choices.map((value) => (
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
                  value={pageSize}
                  onChange={(e) => update({ pageSize: Number(e.target.value) })}
                >
                  {[2, 3, 5].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </label>
              <button onClick={() => update()}>Reset</button>
              <div role="group" aria-label="Visible columns">
                {order.map((key) => (
                  <button
                    key={key}
                    aria-pressed={columns.includes(key)}
                    disabled={columns.length === 1 && columns[0] === key}
                    onClick={() => toggle(key)}
                  >
                    {columns.includes(key) && <Icon name="tick" size={14} />}
                    {title(key)}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}
      <div className="cb-table-scroll">
        <table className="cb-data-table" aria-label={label}>
          <thead>
            <tr>
              {columns.map((key, i) => (
                <th
                  key={key}
                  scope="col"
                  draggable={!!customize}
                  data-target={target === key}
                  onDragStart={(e) => e.dataTransfer.setData("application/x-cogs-column", key)}
                  onDragOver={(e) => {
                    if (!customize || !e.dataTransfer.types.includes("application/x-cogs-column"))
                      return;
                    e.preventDefault();
                    setTarget(key);
                  }}
                  onDragEnd={() => setTarget(undefined)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setTarget(undefined);
                    if (customize) move(e.dataTransfer.getData("application/x-cogs-column"), key);
                  }}
                  aria-sort={sortBy !== key ? "none" : descending ? "descending" : "ascending"}
                >
                  <button onClick={() => sort(key)}>
                    {title(key)}
                    <Icon name={sortBy !== key ? "sort" : descending ? "down" : "up"} />
                  </button>
                  {customize && (
                    <div>
                      {[-1, 1].map((offset) => (
                        <button
                          key={offset}
                          disabled={!columns[i + offset]}
                          aria-label={`Move ${title(key)} ${offset < 0 ? "left" : "right"}`}
                          onClick={() => move(key, columns[i + offset]!)}
                        >
                          <Icon name={offset < 0 ? "left" : "right"} />
                        </button>
                      ))}
                    </div>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>{children}</tbody>
        </table>
      </div>
      {!pages && <span role="status">No matches</span>}
      {pages > 0 && pageSize && (
        <div className="cb-table-pages">
          <button disabled={!page} onClick={() => update({ page: page - 1 })}>
            Previous
          </button>
          <span aria-live="polite">
            Page {page + 1} of {pages}
          </span>
          <button disabled={page + 1 >= pages} onClick={() => update({ page: page + 1 })}>
            Next
          </button>
        </div>
      )}
    </>
  );
}
