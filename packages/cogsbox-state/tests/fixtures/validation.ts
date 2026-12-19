import { createPluginContext } from '../../src/plugins';
import { z } from 'zod';

export const userFormSchema = z.object({
  username: z.string().min(3, 'Username must be at least 3 characters'),
  email: z.string().email('Invalid email address'),
});

export function createValidatorPlugin() {
  const { createPlugin } = createPluginContext({
    options: z.object({
      schema: z.custom<typeof userFormSchema>(),
    }),
  });

  return createPlugin('validator').onFormUpdate((params) => {
    if (params.event.activityType !== 'blur') return;

    const fieldName = params.event.path.at(-1);
    if (!fieldName) return;

    const result = params.options.schema.safeParse(params.getState());

    if (!result.success) {
      const errors = result.error.issues
        .filter((issue) => String(issue.path[0]) === fieldName)
        .map((issue) => ({
          path: issue.path.map(String),
          message: issue.message,
          code: issue.code,
        }));

      if (errors.length > 0) {
        params.addZodErrors(errors);
      }
    }
  });
}

export function createShapeStylePlugin() {
  const { createPlugin } = createPluginContext({
    options: z.object({
      schema: z.custom<typeof userFormSchema>(),
      fieldToGroup: z.record(z.string(), z.array(z.string())),
      groups: z.record(
        z.string(),
        z.object({
          deps: z.array(z.string()),
        }),
      ),
    }),
  });

  return createPlugin('shapeValidator').onFormUpdate((params) => {
    if (params.event.activityType !== 'blur') return;

    const fieldName = params.event.path.at(-1);
    if (!fieldName) return;

    const { schema, fieldToGroup, groups } = params.options;

    const affectedGroups = fieldToGroup[fieldName] ?? [];
    const relatedFields = new Set<string>();
    for (const groupName of affectedGroups) {
      for (const dep of groups[groupName]?.deps ?? []) {
        relatedFields.add(dep);
      }
    }

    const result = schema.safeParse(params.getState());
    if (!result.success) {
      const errors = result.error.issues
        .filter((issue) => {
          const issueField = String(issue.path[0]);
          return issueField === fieldName || relatedFields.has(issueField);
        })
        .map((issue) => ({
          path: issue.path.map(String),
          message: issue.message,
          code: issue.code,
        }));

      if (errors.length > 0) {
        params.addZodErrors(errors);
      }
    }
  });
}
