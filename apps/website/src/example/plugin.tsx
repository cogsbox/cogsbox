import { createPluginContext } from "cogsbox-state";
import { tableView, type TableOptions } from "./table";
import { Columns, Rows, Pagination, Controls } from "./TableView";

const { createPlugin } = createPluginContext();

export const tablePlugin = createPlugin("table").methods(({ array }) => ({
  table: array((field, config: string[] | TableOptions = {}) => {
    const view = tableView(field, config);
    return (
      <>
        <input {...view.searchProps} />
        <Controls view={view} />
        <div className="cb-table-scroll">
          <table aria-label={view.label}>
            <Columns view={view} />
            <Rows view={view} />
          </table>
        </div>
        <Pagination view={view} />
      </>
    );
  }),
}));
