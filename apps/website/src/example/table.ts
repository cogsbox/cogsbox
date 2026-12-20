import type { ChainMethodContext, StateObject } from "cogsbox-state";

export type TableOptions = {
  columns?: string[];
  labels?: Record<string, string>;
  format?: Record<string, (value: unknown) => React.ReactNode>;
  customize?: boolean;
  filterBy?: string;
  pageSize?: number;
};
type Settings = {
  query: string;
  page: number;
  sortBy: string | null;
  direction: "asc" | "desc";
  order: string[];
  hidden: string[];
  filter: string;
  pageSize: number;
};

function cell(row: unknown, key: string): unknown {
  return row !== null && typeof row === "object"
    ? (row as Record<string, unknown>)[key]
    : undefined;
}

// Only view settings belong in field metadata. The source array stays intact.
export function tableView(
  thisArray: StateObject<unknown[]>,
  field: ChainMethodContext,
  config: string[] | TableOptions,
  paginate = true,
) {
  const options = Array.isArray(config) ? { columns: config } : config;
  const source = thisArray.$get();
  const firstRow = source[0];
  const keys =
    options.columns ??
    Object.keys(firstRow != null && typeof firstRow === "object" ? firstRow : {});
  const defaults: Settings = {
    query: "",
    page: 0,
    sortBy: null,
    direction: "asc",
    order: keys,
    hidden: [],
    filter: "",
    pageSize: options.pageSize ?? 3,
  };
  field.watchPluginMeta("view");
  const settings: Settings = { ...defaults, ...field.getFieldMetaData() };
  const { query, sortBy, direction, hidden, filter, pageSize } = settings;
  const order = [
    ...settings.order.filter((key) => keys.includes(key)),
    ...keys.filter((key) => !settings.order.includes(key)),
  ];
  const columns = order.filter((key) => !hidden.includes(key));
  const title = (key: string) =>
    options.labels?.[key] ?? key.charAt(0).toUpperCase() + key.slice(1);
  const { filterBy } = options;
  const choices = filterBy
    ? [...new Set(source.map((row) => String(cell(row, filterBy) ?? "")))].filter(Boolean).sort()
    : [];
  const search = query.trim().toLowerCase();
  let matches = thisArray.$filter(
    (row) =>
      (!filterBy || !filter || String(cell(row, filterBy)) === filter) &&
      columns.some((key) =>
        String(cell(row, key) ?? "")
          .toLowerCase()
          .includes(search),
      ),
  );
  if (sortBy && columns.includes(sortBy)) {
    const collator = new Intl.Collator(undefined, { numeric: true });
    matches = matches.$sort(
      (a, b) =>
        collator.compare(String(cell(a, sortBy) ?? ""), String(cell(b, sortBy) ?? "")) *
        (direction === "asc" ? 1 : -1),
    );
  }
  const matchCount = matches.$get().length;
  const pageCount = Math.max(1, Math.ceil(matchCount / pageSize));
  const page = Math.min(settings.page, pageCount - 1);
  const rows = paginate
    ? matches.$filter((_, index) => index >= page * pageSize && index < (page + 1) * pageSize)
    : matches;
  function commit(patch: Partial<Settings>) {
    field.setFieldMetaData({ ...settings, ...patch });
    field.notifyPluginMeta("view");
  }
  function setQuery(query: string) {
    commit({ query, page: 0 });
  }
  return {
    ...settings,
    options,
    title,
    choices,
    order,
    reset: () => commit(defaults),
    setFilter: (filter: string) => commit({ filter, page: 0 }),
    setPageSize: (pageSize: number) => commit({ pageSize, page: 0 }),
    toggleColumn(key: string) {
      const show = hidden.includes(key);
      if (!show && columns.length <= 1) return;
      commit({
        hidden: show ? hidden.filter((item) => item !== key) : [...hidden, key],
        sortBy: sortBy === key ? null : sortBy,
        page: 0,
      });
    },
    move(key: string, target: string) {
      if (key === target || !columns.includes(key) || !columns.includes(target)) return;
      const next = order.filter((item) => item !== key);
      next.splice(order.indexOf(target), 0, key);
      commit({ order: next });
    },
    columns,
    label: field.path.at(-1),
    searchProps: {
      type: "search",
      "aria-label": "Search table",
      placeholder: "Search " + columns.map(title).join(" or "),
      value: query,
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => setQuery(event.target.value),
    },
    rows,
    hasRows: matchCount > 0,
    cell,
    page,
    pageCount,
    sort: (column: string) =>
      commit({
        sortBy: column,
        direction: sortBy === column && direction === "asc" ? "desc" : "asc",
        page: 0,
      }),
    setPage: (page: number) => commit({ page: Math.max(0, Math.min(page, pageCount - 1)) }),
  };
}
