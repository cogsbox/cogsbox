import { createPluginContext, type MethodContext } from "cogsbox-state";
import { TableView } from "./TableView";

type Row = Record<string, string | number>;
const { createPlugin } = createPluginContext();
const { compare } = new Intl.Collator(undefined, { numeric: true });

export const tablePlugin = createPlugin("table").array({ table });

function table(ctx: MethodContext<Row[]>, keys: string[], options: TableOptions = {}) {
  const arrayField = ctx.state;
  ctx.watchPluginMeta();
  const state: TableState = ctx.getFieldMetaData() ?? {};

  const { order = keys, hidden = [], sortBy, descending, pageSize = options.pageSize } = state;
  const columns = order.filter((key) => !hidden.includes(key));
  const search = state.query?.trim().toLowerCase() ?? "";
  const { filterBy, format } = options;

  const rows = arrayField
    .$filter((row) => !filterBy || !state.filter || String(row[filterBy]) === state.filter)
    .$filter((row) =>
      columns.some((key) =>
        String(row[key] ?? "")
          .toLowerCase()
          .includes(search),
      ),
    )
    .$sort((a, b) =>
      sortBy ? compare(String(a[sortBy]), String(b[sortBy])) * (descending ? -1 : 1) : 0,
    );

  const count = rows.$get().length;
  const pages = pageSize ? Math.ceil(count / pageSize) : Number(count > 0);
  const page = Math.min(state.page ?? 0, Math.max(0, pages - 1));
  const choices = filterBy ? arrayField.$map((row) => String(row[filterBy]?.$get() ?? "")) : [];

  return (
    <TableView
      {...{ state, options, order, columns, count, page, pages }}
      label={ctx.path.at(-1) ?? ctx.stateKey}
      choices={[...new Set(choices)].filter(Boolean).sort()}
      update={(changes) => {
        if (changes) ctx.setFieldMetaData({ page: 0, ...changes });
        else ctx.removeFieldMetaData();
        ctx.notifyPluginMeta();
      }}
      sort={(key) => {
        const current: TableState = ctx.getFieldMetaData() ?? {};
        ctx.setFieldMetaData({
          page: 0,
          sortBy: key,
          descending: current.sortBy === key && !current.descending,
        });
        ctx.notifyPluginMeta();
      }}
      toggle={(key) => {
        ctx.setFieldMetaData({
          page: 0,
          hidden: hidden.includes(key) ? hidden.filter((item) => item !== key) : [...hidden, key],
          sortBy: sortBy === key ? undefined : sortBy,
        });
        ctx.notifyPluginMeta();
      }}
      move={(key, to) => {
        const current: TableState = ctx.getFieldMetaData() ?? {};
        const { order = keys, hidden = [], page = 0 } = current;
        if (
          key === to ||
          !order.includes(key) ||
          !order.includes(to) ||
          hidden.includes(key) ||
          hidden.includes(to)
        )
          return;

        const next = order.filter((item) => item !== key);
        next.splice(order.indexOf(to), 0, key);
        ctx.setFieldMetaData({ order: next, page });
        ctx.notifyPluginMeta();
      }}
    >
      {rows
        .$filter((_, i) => !pageSize || Math.floor(i / pageSize) === page)
        .$list((row) => (
          <tr>
            {columns.map((key) => {
              const value = row[key]?.$get();
              return <td key={key}>{format?.[key]?.(value) ?? value}</td>;
            })}
          </tr>
        ))}
    </TableView>
  );
}

export type TableOptions = {
  labels?: Record<string, string>;
  format?: Record<string, (value: unknown) => React.ReactNode>;
  customize?: boolean;
  filterBy?: string;
  pageSize?: number;
};

export type TableState = {
  order?: string[];
  hidden?: string[];
  filter?: string;
  query?: string;
  sortBy?: string;
  descending?: boolean;
  pageSize?: number;
  page?: number;
};
