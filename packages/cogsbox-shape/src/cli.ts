#!/usr/bin/env node
import { Command } from "commander";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { tsImport } from "tsx/esm/api";
import { generateSQL } from "./generateSQL.js";

const cli = new Command().name("cogsbox-shape")
  .description("Generate SQL for a Cogsbox Shape schema")
  .version(JSON.parse(readFileSync(new URL("../package.json",import.meta.url),"utf8")).version);

cli.command("generate-sql <file>")
  .option("-o, --output <path>", "Output SQL file", "./cogsbox-shape-sql.sql")
  .option("--no-foreign-keys", "Skip foreign key constraints")
  .action(async (file: string, options: {output:string; foreignKeys:boolean}) => {
    const url = pathToFileURL(resolve(file)).href;
    const mod = /\.[cm]?tsx?$/.test(file) ? await tsImport(url, import.meta.url) : await import(url);
    const schemas = mod.schemas ?? mod.default?.schemas;
    if (!schemas) throw new Error("Export a named schemas object from " + file);
    await generateSQL(schemas, options.output, {includeForeignKeys:options.foreignKeys});
  });

await cli.parseAsync();
