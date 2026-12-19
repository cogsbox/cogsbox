import type { TRPCLink } from '@trpc/client';
import type { AnyRouter } from '@trpc/server';
import { observable } from '@trpc/server/observable';
import { getGlobalStore, type ValidationError } from '../store.js';

type Issue = { path: (string | number)[]; message: string };
export interface ValidationLinkOptions {
  /** Return undefined to ignore a procedure. Defaults to the full procedure path. */
  stateKey?: string | ((procedure: string) => string | undefined);
  severity?: 'warning' | 'error';
}

function issuesFrom(error: { message: string; data?: unknown }): Issue[] {
  const data = error.data as {
    zodError?: { fieldErrors?: unknown };
    issues?: unknown;
  } | null;
  let payload = data?.issues ?? data?.zodError?.fieldErrors;
  if (payload == null) {
    try {
      payload = JSON.parse(error.message);
    } catch {
      return [];
    }
  }
  if (Array.isArray(payload)) {
    return payload.filter(
      (issue): issue is Issue =>
        Array.isArray(issue?.path) && typeof issue.message === 'string'
    );
  }
  if (!payload || typeof payload !== 'object') return [];
  return Object.entries(payload).flatMap(([field, messages]) =>
    (Array.isArray(messages) ? messages : [messages])
      .filter((message): message is string => typeof message === 'string')
      .map((message) => ({ path: field.split('.'), message }))
  );
}

// Only touch existing form fields. Array indices refer to the store's stable row keys.
function fieldPath(key: string, segments: Issue['path']) {
  const store = getGlobalStore.getState();
  const path: string[] = [];
  for (const segment of segments) {
    if (typeof segment !== 'number' && typeof segment !== 'string') return;
    const node = store.getShadowNode(key, path);
    const keys = node?._meta?.arrayKeys;
    const field = keys ? keys[Number(segment)] : String(segment);
    if (!node || !field || field === '_meta' || !Object.hasOwn(node, field))
      return;
    path.push(field);
  }
  return path;
}

export function createTrpcValidationLink<Router extends AnyRouter>(
  options: ValidationLinkOptions = {}
): TRPCLink<Router> {
  return () => {
    const previous = new Map<string, string[][]>();
    return ({ op, next }) =>
      observable((observer) => {
        const key =
          typeof options.stateKey === 'function'
            ? options.stateKey(op.path)
            : (options.stateKey ?? op.path);
        function apply(issues: Issue[]) {
          if (!key) return;
          const store = getGlobalStore.getState();
          const code = 'trpc:' + op.path;
          const scope = JSON.stringify([key, op.path]);
          const grouped = new Map<
            string,
            { path: string[]; errors: ValidationError[] }
          >();
          for (const path of previous.get(scope) ?? [])
            grouped.set(JSON.stringify(path), { path, errors: [] });
          for (const issue of issues) {
            const path = fieldPath(key, issue.path);
            if (!path) continue;
            const id = JSON.stringify(path);
            const field = grouped.get(id) ?? { path, errors: [] };
            field.errors.push({
              source: 'api',
              code,
              message: issue.message,
              severity: options.severity ?? 'warning',
            });
            grouped.set(id, field);
          }
          const active: string[][] = [];
          for (const { path, errors } of grouped.values()) {
            const meta = store.getShadowMetadata(key, path);
            if (!meta) continue;
            if (errors.length) active.push(path);
            const old = meta.validation?.errors ?? [];
            const kept = old.filter(
              (e) => e.source !== 'api' || e.code !== code
            );
            if (!errors.length && old.length === kept.length) continue;
            const combined = [...kept, ...errors];
            store.setShadowMetadata(key, path, {
              validation: {
                status: combined.length ? 'INVALID' : 'NOT_VALIDATED',
                errors: combined,
              },
            });
            store.notifyPathSubscribers([key, ...path].join('.'), {
              type: 'VALIDATION_UPDATE',
            });
          }
          if (active.length) previous.set(scope, active);
          else previous.delete(scope);
        }
        return next(op).subscribe({
          next(value) {
            apply([]);
            observer.next(value);
          },
          error(error) {
            apply(issuesFrom(error));
            observer.error(error);
          },
          complete() {
            observer.complete();
          },
        });
      });
  };
}

/** Existing link factory, now imported from cogsbox-state/trpc. */
export function useCogsTrpcValidationLink<Router extends AnyRouter>(
  options: ValidationLinkOptions & { log?: boolean } = {}
) {
  return () => createTrpcValidationLink<Router>(options);
}
