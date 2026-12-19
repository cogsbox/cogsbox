import { createSchemaBox, s, schema } from "cogsbox-shape";
import { createShapePlugin } from "cogsbox-shape/state";
import { createCogsState } from "cogsbox-state";

const memo = schema({
  _tableName: "memos",
  title: s.sqlite({ type: "text" }).client({ value: "Project brief" }),
});
const box = createSchemaBox({ memo }, {});

// A local adapter stands in for a server.
let saved = box.memo.generateDefaults();
const plugin = createShapePlugin(box, {
  server: {
    memo: {
      save: async ({ value }) => {
        saved = box.memo.schemas.client.parse(value);
        return saved;
      },
      load: async () => saved,
    },
  },
});
const { useCogsState } = createCogsState({}, { plugins: [plugin] });

export default function Adapter() {
  const record = useCogsState("memo");
  const status = record.$status();
  return (
    <>
      <label>
        Title
        <input value={record.title.$get()} onChange={(e) => record.title.$update(e.target.value)} />
      </label>
      <div>
        <button onClick={() => record.$save()}>Save locally</button>
        <button onClick={() => record.$load()}>Reload saved</button>
      </div>
      <p role="status">
        Save · {status.saveStatus} / Load · {status.loadStatus}
      </p>
    </>
  );
}
