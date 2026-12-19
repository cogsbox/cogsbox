import { createSchemaBox, s, schema } from "cogsbox-shape";
import { taskFields } from "./tasks";

const tasks = schema({ ...taskFields, links: s.hasMany() });
const tags = schema({
  _tableName: "tags",
  id: s.sqlite({ type: "int", pk: true }),
  name: s.sqlite({ type: "text" }),
});

const links = schema({
  _tableName: "task_tags",
  taskId: s.reference(() => tasks.id),
  tagId: s.reference(() => tags.id),
  tag: s.hasOne(),
});

export const schemas = { tags, links };
export const box = createSchemaBox(
  { tasks, links, tags },
  {
    tasks: { links: { fromKey: "id", toKey: links.taskId } },
    links: { tag: { fromKey: "tagId", toKey: tags.id } },
  },
);
