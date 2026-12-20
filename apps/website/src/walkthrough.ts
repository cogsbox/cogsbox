import { z } from "zod";
import type { ShapeStep, StateStep } from "./catalog";
import { box as basic } from "./example/basic";
import { box as transformed } from "./example/transforms";
import { box as expanded } from "./example/fields";
import { fieldsSql } from "./example/relations/contacts.json";

import basicSource from "./example/basic.ts?raw";
import fieldsSource from "./example/fields.ts?raw";
import transformedSource from "./example/transforms.ts?raw";
import validatedSource from "./example/schema.ts?raw";
import directory from "./example/directory.ts?raw";
import functions from "./example/DirectoryFields.tsx?raw";
import componentCode from "./example/contact.tsx?raw";
import setupCode from "./example/setup.ts?raw";
import sql from "./example/contacts.sql?raw";

export type SchemaStep = Exclude<ShapeStep, "relations" | "query" | "schema-validation">;

function schemaAt(step: SchemaStep) {
  if (step === "schema") return { box: basic, source: basicSource, match: /sqlite\(/ };
  if (step === "fields") {
    return { box: expanded, source: fieldsSource, match: /sqlOnly|selected:/ };
  }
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

type ComponentExample = { name: string; type?: string; match: RegExp };

export function clientFiles(step: StateStep): CodeFile[] {
  if (step.group === "state") {
    const example: ComponentExample = {
      reactive: { name: "Contact", match: /\$index|\$get|\$toggle|\$update/ },
      collections: { name: "Collection", match: /\$list|\$toggle|\$insert|\$cut/ },
      filter: {
        name: "FilteredContacts",
        type: "View",
        match: /\$filter|\$sort|ascending \?|\$toggle/,
      },
      selection: {
        name: "Selection",
        match: /\$isSelected|\$toggleSelected|\$getSelected|selected\.email\.\$formElement/,
      },
    }[step.id];
    return [
      { file: "directory.ts", source: directory, match: / = createCogsState/ },
      {
        file: "contact.tsx",
        source: component(functions, example.name, example.type),
        match: example.match,
      },
    ];
  }

  const validation = step.id === "validation";
  const example: ComponentExample = {
    integration: { name: "Contact", match: /useCogsState\(|\$toggle|\$update/ },
    forms: { name: "ContactForm", match: /\$formElement|\$inputProps/ },
    validation: {
      name: "ValidatedForm",
      type: "Row",
      match: /message|validateGroup|transforms.parseForDb\(contact/,
    },
  }[step.id];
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

export function generated(step: SchemaStep) {
  const {
    box: { contact },
    source,
    match,
  } = schemaAt(step);
  const types = (["client", "sql"] as const).map((key) => {
    const shape = contact.schemas[key].shape;
    const fields = Object.entries(shape).map(([field, schema]) => {
      const type =
        schema instanceof z.ZodEnum
          ? schema.options.map((value) => JSON.stringify(value)).join(" | ")
          : schema.type;
      return "  " + field + ": " + type + ";";
    });
    return ["type " + (key === "client" ? "Client" : "Database") + " = {", ...fields, "};"].join(
      "\n",
    );
  });
  return {
    source,
    match,
    types,
    sql: step === "fields" ? fieldsSql : sql.trim(),
    defaults: JSON.stringify(contact.generateDefaults(), null, 2),
  };
}
