import { createPluginContext } from "cogsbox-state";
import { tableView, type TableOptions } from "./table";
import { Columns, Rows, Pagination, Controls } from "./TableView";

const { createPlugin } = createPluginContext();
const pluginName = "table";

export function createTablePlugin({ paginate = true } = {}) {
  return createPlugin(pluginName).methods(({ array }) => ({
    table: array((thisArray, config: string[] | TableOptions = {}) => {
      const view = tableView(thisArray, thisArray.$getPluginContext(pluginName), config, paginate);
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
          {view.hasRows ? (
            paginate && <Pagination view={view} />
          ) : (
            <span role="status">No matches</span>
          )}
        </>
      );
    }),
  }));
}

export const tablePlugin = createTablePlugin();
