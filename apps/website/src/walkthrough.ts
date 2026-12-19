import { box as basic } from "./example/basic";
import { box as transformed } from "./example/transforms";

import basicSource from "./example/basic.ts?raw";
import transformedSource from "./example/transforms.ts?raw";
import validatedSource from "./example/schema.ts?raw";
import directory from "./example/directory.ts?raw";
import functions from "./example/DirectoryFields.tsx?raw";
import componentCode from "./example/contact.tsx?raw";
import setupCode from "./example/setup.ts?raw";
import sql from "./example/contacts.sql?raw";

export function schemaAt(step: number) {
  if (step === 1) return { box: basic, source: basicSource, match: /sqlite\(/ };
  return {
    box: transformed,
    source: transformedSource,
    match: /boolean|transform\(|toClient:|toDb:/,
  };
}

// Keep each component with the imports and types it uses in this step.
function component(source: string, name: string, type?: string) {
  const start = source.indexOf("export function " + name + "(");
  const end = source.indexOf("\n}", start);
  if (start < 0 || end < 0) throw new Error("Missing example component " + name);
  const imports = source
    .split(/\r?\n/)
    .filter(
      (line) => line.startsWith("import ") && (type === "Row" || line.includes("useCogsState")),
    );
  const declaration =
    type && source.split(/\r?\n/).find((line) => line.includes("type " + type + " ="));
  return [imports.join("\n"), declaration, source.slice(start, end + 2)]
    .filter(Boolean)
    .join("\n\n");
}

type CodeFile = { file: string; source: string; match?: RegExp };

export function clientFiles(step: number): CodeFile[] {
  if (step < 7) {
    const example = [
      { name: "Contact", match: /\$index|\$get|\$toggle|\$update/ },
      { name: "Collection", match: /\$list|\$toggle|\$insert|\$cut/ },
      { name: "FilteredContacts", type: "View", match: /\$filter|\$sort|ascending \?|\$toggle/ },
      { name: "Selection", type: "View", match: /\$isSelected|\$setSelected|\$getSelected/ },
    ][step - 3]!;
    return [
      { file: "directory.ts", source: directory, match: / = createCogsState/ },
      {
        file: "contact.tsx",
        source: component(functions, example.name, example.type),
        match: example.match,
      },
    ];
  }

  const validation = step === 9;
  const example = [
    { name: "Contact", match: /useCogsState\(|\$toggle|\$update/ },
    { name: "ContactForm", match: /\$formElement|\$inputProps/ },
    { name: "ValidatedForm", type: "Row", match: /message|validateGroup|transforms.toDb\(contact/ },
  ][step - 7]!;
  return [
    {
      file: "schema.ts",
      source: validation ? validatedSource : transformedSource,
      match: validation ? /z\.email\(/ : /createSchemaBox\(/,
    },
    { file: "setup.ts", source: setupCode, match: /createShapePlugin\(|createCogsState\(/ },
    {
      file: "contact.tsx",
      source: component(componentCode, example.name, example.type),
      match: example.match,
    },
  ];
}

export function generated(step: number) {
  const { contact } = schemaAt(step).box;
  const types = (["client", "sql"] as const).map((key) => {
    const shape = contact.schemas[key].shape;
    const fields = Object.entries(shape).map(
      ([field, schema]) => "  " + field + ": " + schema.type + ";",
    );
    return ["type " + (key === "client" ? "Client" : "Database") + " = {", ...fields, "};"].join(
      "\n",
    );
  });
  return { types, sql: sql.trim(), defaults: JSON.stringify(contact.generateDefaults(), null, 2) };
}
