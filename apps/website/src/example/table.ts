import type { ChainMethodContext } from "cogsbox-state";

type Row = Record<string, unknown>;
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
  sortBy: keyof Row | null;
  direction: "asc" | "desc";
  order: string[];
  hidden: string[];
  filter: string;
  pageSize: number;
};

// Only view settings belong in field metadata. The source array stays intact.
export function tableView(field: ChainMethodContext, config: string[] | TableOptions) {
  const options = Array.isArray(config) ? { columns: config } : config;
  const source: Row[] = field.$get();
  const keys = options.columns ?? Object.keys(source[0] ?? {});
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
    ? [...new Set(source.map((row) => String(row[filterBy] ?? "")))].filter(Boolean).sort()
    : [];
  const search = query.trim().toLowerCase();
  const matches = source.filter(
    (row) =>
      (!filterBy || !filter || String(row[filterBy]) === filter) &&
      columns.some((key) =>
        String(row[key] ?? "")
          .toLowerCase()
          .includes(search),
      ),
  );
  if (sortBy && columns.includes(sortBy)) {
    const collator = new Intl.Collator(undefined, { numeric: true });
    matches.sort(
      (a, b) =>
        collator.compare(String(a[sortBy] ?? ""), String(b[sortBy] ?? "")) *
        (direction === "asc" ? 1 : -1),
    );
  }
  const pageCount = Math.max(1, Math.ceil(matches.length / pageSize));
  const page = Math.min(settings.page, pageCount - 1);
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
    rows: matches.slice(page * pageSize, (page + 1) * pageSize),
    page,
    pageCount,
    sort: (column: keyof Row) =>
      commit({
        sortBy: column,
        direction: sortBy === column && direction === "asc" ? "desc" : "asc",
        page: 0,
      }),
    setPage: (page: number) => commit({ page: Math.max(0, Math.min(page, pageCount - 1)) }),
  };
}
