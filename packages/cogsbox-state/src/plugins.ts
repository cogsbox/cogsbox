import { z } from 'zod';
import type { ReactNode, RefObject } from 'react';
import { StateObject, UpdateType, UpdateTypeDetail } from './CogsState.js';
import {
  getGlobalStore,
  getAllFieldElements,
  setAllFieldsDisabled,
} from './store.js';
import { ClientActivityEvent } from './pluginStore.js';

type Prettify<T> = { [K in keyof T]: T[K] } & {};

export type ChainMethodContext<
  TOptions = any,
  THookReturn = any,
  TValue = any,
> = {
  state: StateObject<TValue>;
  stateKey: string;
  path: string[];
  pluginName: string;
  options: TOptions | undefined;
  hookData?: THookReturn;
  $get: () => TValue;
  $update: UpdateType<TValue>;
  $applyOperation: (operation: any, metaData?: Record<string, any>) => void;
  getFieldMetaData: () => any;
  setFieldMetaData: (data: Record<string, any>) => void;
  removeFieldMetaData: () => void;
  watchPluginMeta: (scope?: string) => void;
  notifyPluginMeta: (scope?: string) => void;
  getFieldRefs: () => RefObject<any>[];
  getFieldElements: () => HTMLElement[];
  setFieldDisabled: (disabled: boolean) => void;
};

/** Shorthand for handlers that require a particular node shape. */
export type MethodContext<TValue> = ChainMethodContext<any, any, TValue>;

type TargetValues = {
  field: any;
  root: any;
  object: object;
  array: unknown[];
  primitive: string | number | boolean | bigint | symbol | null | undefined;
  string: string;
  number: number;
  boolean: boolean;
};

const methodTargets = [
  'root',
  'field',
  'object',
  'array',
  'primitive',
  'string',
  'number',
  'boolean',
] as const satisfies readonly (keyof TargetValues)[];
export type ChainMethodTarget = (typeof methodTargets)[number];
export type ChainMethodHandler<TContext = ChainMethodContext> = (
  ctx: TContext,
  ...args: any[]
) => any;

// The proxy handles these names before checking plugin methods.
const builtInMethods = [
  '$derive',
  '$get',
  '_applyUpdate',
  '_componentId',
  '_getEffectiveSetState',
  '_index',
  '_initialState',
  '_path',
  '_rebuildStateShape',
  '_stateKey',
  'addPluginMetaData',
  'addZodValidation',
  'applyJsonPatch',
  'applyOperation',
  'clearSelected',
  'clearValidation',
  'clearZodValidationPaths',
  'cut',
  'cutByValue',
  'cutSelected',
  'cutThis',
  'derive',
  'filter',
  'find',
  'findWith',
  'formElement',
  'formInput',
  'get',
  'getComponents',
  'getLocalStorage',
  'getPluginContext',
  'getPluginMetaData',
  'getSelected',
  'getSelectedIndex',
  'index',
  'initializeAndMergeShadowState',
  'inputProps',
  'insert',
  'insertMany',
  'isSelected',
  'isolate',
  'last',
  'list',
  'map',
  'middleware',
  'removePluginMetaData',
  'removeStorage',
  'removeValidation',
  'revertToInitialState',
  'setOptions',
  'setRaw',
  'setSelected',
  'setValidation',
  'showValidationErrors',
  'sort',
  'stateFlattenOn',
  'toggle',
  'toggleByValue',
  'toggleSelected',
  'uniqueInsert',
  'update',
  'updateInitialState',
  'validate',
  'validationErrors',
  'validationWrapper',
] as const;
type ReservedMethod = (typeof builtInMethods)[number];
const reservedMethods = new Set<string>(builtInMethods);

// The contextual signature types inline callbacks. Check each inferred signature
// separately so an author can narrow the row type without losing those hints.
type Handlers<Value, O, H> = Record<
  string,
  ChainMethodHandler<ChainMethodContext<O, H, Value>> | CallableFunction
>;

type MethodMap = Record<string, CallableFunction>;
type ScopedTarget = Exclude<ChainMethodTarget, 'root'>;
type ScopedMethods = {
  path: string[];
  target: ScopedTarget;
  methods: MethodMap;
};
export type ChainMethodDefinitions = {
  groups?: Partial<Record<ChainMethodTarget, MethodMap>>;
  paths?: ScopedMethods[];
};

type RequiredValue<C, Fallback> = C extends { $get(): infer V }
  ? V
  : C extends { state: { $get(): infer V } }
    ? V
    : Fallback;

type ValidHandler<F, Value, O, H> = F extends (
  ctx: infer C,
  ...args: any[]
) => any
  ? RequiredValue<C, Value> extends infer V
    ? [V] extends [Value]
      ? ChainMethodContext<O, H, V> extends C
        ? unknown
        : never
      : never
    : never
  : never;

type CheckMethods<M, Value, O, H> = {
  [K in keyof M]: K extends ReservedMethod
    ? never
    : ValidHandler<M[K], Value, O, H>;
};

// A plugin may provide several slices with different keys. Select across all
// branches, keeping only the values from branches containing the selected key.
type Keys<T> = T extends object ? keyof T & string : never;
type Child<T, K> = T extends unknown
  ? K extends keyof T
    ? T[K]
    : never
  : never;
type Item<T> = T extends unknown[]
  ? T[number]
  : T extends object
    ? T[keyof T]
    : never;
declare const selection: unique symbol;
type Selection<T, P extends string[]> = { [selection]: { value: T; path: P } };
export type MethodPath<T, P extends string[] = []> = Selection<T, P> & {
  [K in Keys<Exclude<T, unknown[]>>]-?: MethodPath<Child<T, K>, [...P, K]>;
} & ([Item<T>] extends [never]
    ? {}
    : { $: MethodPath<Item<T>, [...P, string]> });

type SelectorRoot<T> = keyof T extends never
  ? MethodPath<unknown>
  : MethodPath<T[keyof T]>;
type PathSelector<T, S> = { select(state: SelectorRoot<T>): S }['select'];
type SelectedPath<S extends Selection<unknown, string[]>> =
  number extends S[typeof selection]['path']['length']
    ? never
    : S[typeof selection]['path'];
type ScopedValue<
  S extends Selection<unknown, string[]>,
  K extends ScopedTarget,
> = unknown extends S[typeof selection]['value']
  ? TargetValues[K]
  : K extends 'object'
    ? Exclude<Extract<S[typeof selection]['value'], object>, unknown[]>
    : Extract<S[typeof selection]['value'], TargetValues[K]>;
type WithPath<
  M,
  S extends Selection<unknown, string[]>,
  K extends ScopedTarget,
  F,
> = Omit<M, 'paths'> & {
  paths: [
    ...(M extends { paths: infer P extends ScopedMethods[] } ? P : []),
    { path: SelectedPath<S>; target: K; methods: F },
  ];
};

type Override<A, B> = Omit<A, keyof B> & B;
type Group<G, K> = K extends keyof G ? G[K] : {};
type ValueTarget<T> = [T] extends [never]
  ? never
  : [T] extends [unknown[]]
    ? 'array'
    : [T] extends [object]
      ? 'object'
      : [T] extends [string]
        ? 'string'
        : [T] extends [number]
          ? 'number'
          : [T] extends [boolean]
            ? 'boolean'
            : never;

type MatchingTarget<T> =
  | 'field'
  | ValueTarget<T>
  | ([T] extends [TargetValues['primitive']] ? 'primitive' : never);
type GroupMethods<G, T, P extends string[]> = Override<
  Override<
    Override<
      Group<G, 'field'>,
      [T] extends [TargetValues['primitive']] ? Group<G, 'primitive'> : {}
    >,
    [ValueTarget<T>] extends [never] ? {} : Group<G, ValueTarget<T>>
  >,
  P extends [] ? Group<G, 'root'> : {}
>;

type PathMethods<Paths, T, P extends string[], Acc = {}> = Paths extends [
  infer Head extends ScopedMethods,
  ...infer Rest,
]
  ? PathMethods<
      Rest,
      T,
      P,
      P extends Head['path']
        ? Head['target'] extends MatchingTarget<T>
          ? Override<Acc, Head['methods']>
          : Acc
        : Acc
    >
  : Acc;

type CallableMethods<M, T> = {
  [
    K in keyof M & string as K extends ReservedMethod
      ? never
      : M[K] extends (ctx: infer C, ...args: any[]) => any
        ? [T] extends [RequiredValue<C, unknown>]
          ? `$${K}`
          : never
        : never
  ]: M[K] extends (ctx: any, ...args: infer A) => infer R
    ? (...args: A) => R
    : never;
};

export type ChainMethodCallables<
  M,
  T = any,
  P extends string[] = [],
> = CallableMethods<
  Override<
    M extends { groups: infer G } ? GroupMethods<G, T, P> : {},
    M extends { paths: infer Paths } ? PathMethods<Paths, T, P> : {}
  >,
  T
>;

export type KeyedTypes<TMap extends Record<string, any>> = {
  __key: 'keyed';
  map: TMap;
};

export const keyedSchema = <TMap extends Record<string, any>>() =>
  z.object({
    __key: z.literal('keyed'),
    map: z.any(),
  }) as z.ZodType<KeyedTypes<TMap>>;

// Helpers: turn a zod object shape into its inferred value shape
type InferZodObject<T extends Record<string, z.ZodTypeAny>> = {
  [K in keyof T]: z.infer<T[K]>;
};
export type InferPerKeyValueMap<
  TMap extends Record<string, Record<string, z.ZodTypeAny>>,
> = {
  [K in keyof TMap]: InferZodObject<TMap[K]>;
};

// Deconstructed cogs methods (no TState)
type DeconstructedCogsMethods<TStateSlice = any> = {
  initialiseState: (data: TStateSlice) => void;
  initialiseShadowState: (data: any) => void;
  applyOperation: (patch: any, meta?: { dontUpdate?: boolean }) => void;
  addZodErrors: (errors: any[]) => void;
  clearZodErrors: (paths: string[][]) => void;
  getState: () => TStateSlice;
  setOptions: (options: any) => void;
};

export function toDeconstructedMethods(stateHandler: StateObject<any>) {
  return {
    initialiseState: (data: any) => {
      stateHandler.$update(data);
    },
    initialiseShadowState: (data: any) => {
      stateHandler.$initializeAndMergeShadowState(data);
    },
    applyOperation: (patch: any, meta?: { dontUpdate?: boolean }) =>
      stateHandler.$applyOperation(patch, meta),
    addZodErrors: (errors: any[]) => stateHandler.$addZodValidation(errors),
    clearZodErrors: (paths: string[][]) =>
      stateHandler.$clearZodValidationPaths(paths),
    getState: () => stateHandler.$get(),
    setOptions: (opts: any) => {
      stateHandler.$setOptions(opts);
    },
  };
}
type ScopedMetadataMethods<TFieldMetaData> = {
  getFieldMetaData: () => TFieldMetaData | undefined;
  setFieldMetaData: (data: Partial<TFieldMetaData>) => void;
  removeFieldMetaData: () => void;
  getFieldRefs: () => RefObject<any>[];
  getFieldElements: () => HTMLElement[];
  setFieldDisabled: (disabled: boolean) => void;
};

// These are the existing global methods that still require a path.
type GlobalMetadataMethods<TFieldMetaData> = {
  getFieldMetaData: (path: string[]) => TFieldMetaData | undefined;
  setFieldMetaData: (path: string[], data: Partial<TFieldMetaData>) => void;
  removeFieldMetaData: (path: string[]) => void;
  getFieldRefs: (path: string[]) => RefObject<any>[];
  getFieldElements: (path: string[]) => HTMLElement[];
  setFieldDisabled: (path: string[], disabled: boolean) => void;
  getAllFieldElements: () => HTMLElement[];
  setAllFieldsDisabled: (disabled: boolean) => void;
};
// Simplified: All params use the same TFieldMetaData type
export type UseHookParams<
  TOptions,
  TPluginMetaData,
  TFieldMetaData,
  TStateSlice = any,
> = DeconstructedCogsMethods<TStateSlice> &
  GlobalMetadataMethods<TFieldMetaData> & {
    stateKey: string;

    getPluginMetaData: () => TPluginMetaData | undefined;
    setPluginMetaData: (data: Partial<TPluginMetaData>) => void;
    removePluginMetaData: () => void;

    options: TOptions;
    pluginName: string;
    isInitialMount: boolean;
  };

export type TransformStateParams<
  TOptions,
  THookReturn,
  TPluginMetaData,
  TFieldMetaData,
  TStateSlice = any,
> = DeconstructedCogsMethods<TStateSlice> &
  GlobalMetadataMethods<TFieldMetaData> & {
    stateKey: string;

    getPluginMetaData: () => TPluginMetaData | undefined;
    setPluginMetaData: (data: Partial<TPluginMetaData>) => void;
    removePluginMetaData: () => void;

    options: TOptions;
    hookData?: THookReturn;
    previousState?: TStateSlice;
    isInitialTransform: boolean;
    pluginName: string;
  };

export type OnUpdateParams<
  TOptions,
  THookReturn,
  TPluginMetaData,
  TFieldMetaData,
  TStateSlice = any,
> = DeconstructedCogsMethods<TStateSlice> &
  ScopedMetadataMethods<TFieldMetaData> & {
    stateKey: string;

    getPluginMetaData: () => TPluginMetaData | undefined;
    setPluginMetaData: (data: Partial<TPluginMetaData>) => void;
    removePluginMetaData: () => void;

    update: UpdateTypeDetail;
    path?: string[];

    options: TOptions;
    hookData?: THookReturn;

    previousValue?: any;
    nextValue?: any;
    updateSource?: 'user' | 'plugin' | 'system';

    pluginName: string;
  };
export type OnFormUpdateParams<
  TOptions,
  THookReturn,
  TPluginMetaData,
  TFieldMetaData,
  TStateSlice = any,
> = DeconstructedCogsMethods<TStateSlice> &
  ScopedMetadataMethods<TFieldMetaData> & {
    stateKey: string;

    getPluginMetaData: () => TPluginMetaData | undefined;
    setPluginMetaData: (data: Partial<TPluginMetaData>) => void;
    removePluginMetaData: () => void;

    path: string[];
    event: ClientActivityEvent; // Update this to use the full event type

    options: TOptions;
    hookData?: THookReturn;

    formState?: 'pristine' | 'dirty' | 'submitting' | 'submitted';
    pluginName: string;
  };

export type FormWrapperParams<
  TOptions,
  THookReturn,
  TPluginMetaData,
  TFieldMetaData,
  TStateSlice = any,
> = ScopedMetadataMethods<TFieldMetaData> & {
  element: ReactNode;
  path: string[];
  stateKey: string;
  options: TOptions;
  hookData?: THookReturn;
  fieldType?: string;
  wrapperDepth?: number;

  // Deconstructed methods
  initialiseState: (data: TStateSlice) => void;
  initialiseShadowState: (data: any) => void;
  applyOperation: (patch: any, meta?: { dontUpdate?: boolean }) => void;
  addZodErrors: (errors: any[]) => void;
  getState: () => TStateSlice;
  setOptions: (options: any) => void;

  getPluginMetaData: () => TPluginMetaData | undefined;
  setPluginMetaData: (data: Partial<TPluginMetaData>) => void;
  removePluginMetaData: () => void;

  pluginName: string;
};

// Unified plugin definition
export type CogsPlugin<
  TName extends string,
  TOptions,
  THookReturn,
  TPluginMetaData,
  TFieldMetaData,
  TChainMethods extends ChainMethodDefinitions = {},
  TInitialState extends Record<string, unknown> = {},
> = {
  name: TName;

  initialState?: () => TInitialState;

  useHook?: (
    params: UseHookParams<TOptions, TPluginMetaData, TFieldMetaData, any>
  ) => THookReturn;

  transformState?: (
    params: TransformStateParams<
      TOptions,
      THookReturn,
      TPluginMetaData,
      TFieldMetaData,
      any
    >
  ) => void;

  onUpdate?: (
    params: OnUpdateParams<
      TOptions,
      THookReturn,
      TPluginMetaData,
      TFieldMetaData,
      any
    >
  ) => void;

  onFormUpdate?: (
    params: OnFormUpdateParams<
      TOptions,
      THookReturn,
      TPluginMetaData,
      TFieldMetaData,
      any
    >
  ) => void;

  formWrapper?: (
    params: FormWrapperParams<
      TOptions,
      THookReturn,
      TPluginMetaData,
      TFieldMetaData,
      any
    >
  ) => ReactNode;

  chainMethods?: TChainMethods;
};

// Metadata helpers
export function createMetadataContext<TPluginMetaData, TFieldMetaData>(
  stateKey: string,
  pluginName: string
) {
  return {
    getPluginMetaData: (): TPluginMetaData | undefined =>
      getGlobalStore
        .getState()
        .getPluginMetaDataMap(stateKey, [])
        ?.get(pluginName) as TPluginMetaData | undefined,

    setPluginMetaData: (data: Partial<TPluginMetaData>) =>
      getGlobalStore
        .getState()
        .setPluginMetaData(stateKey, [], pluginName, data),

    removePluginMetaData: () =>
      getGlobalStore.getState().removePluginMetaData(stateKey, [], pluginName),

    getFieldMetaData: (path: string[]): TFieldMetaData | undefined =>
      getGlobalStore
        .getState()
        .getPluginMetaDataMap(stateKey, path)
        ?.get(pluginName) as TFieldMetaData | undefined,

    setFieldMetaData: (path: string[], data: Partial<TFieldMetaData>) =>
      getGlobalStore
        .getState()
        .setPluginMetaData(stateKey, path, pluginName, data),

    removeFieldMetaData: (path: string[]) =>
      getGlobalStore
        .getState()
        .removePluginMetaData(stateKey, path, pluginName),
    getFieldRefs: (path: string[]): RefObject<any>[] => {
      const meta = getGlobalStore.getState().getShadowMetadata(stateKey, path);
      if (!meta?.clientActivityState?.elements) return [];
      const refs: RefObject<any>[] = [];
      meta.clientActivityState.elements.forEach((entry: any) => {
        if (entry.domRef?.current) refs.push(entry.domRef);
      });
      return refs;
    },

    getFieldElements: (path: string[]): HTMLElement[] => {
      const meta = getGlobalStore.getState().getShadowMetadata(stateKey, path);
      if (!meta?.clientActivityState?.elements) return [];
      const elements: HTMLElement[] = [];
      meta.clientActivityState.elements.forEach((entry: any) => {
        if (entry.domRef?.current) elements.push(entry.domRef.current);
      });
      return elements;
    },

    setFieldDisabled: (path: string[], disabled: boolean) => {
      const meta = getGlobalStore.getState().getShadowMetadata(stateKey, path);
      if (!meta?.clientActivityState?.elements) return;
      meta.clientActivityState.elements.forEach((entry: any) => {
        const el = entry.domRef?.current;
        if (!el) return;
        if ('disabled' in el) el.disabled = disabled;
        else {
          el.style.pointerEvents = disabled ? 'none' : '';
          el.setAttribute('aria-disabled', String(disabled));
        }
      });
    },
    getAllFieldElements: (): HTMLElement[] => {
      return getAllFieldElements(stateKey);
    },

    setAllFieldsDisabled: (disabled: boolean): void =>
      setAllFieldsDisabled(stateKey, disabled),
  };
}

export function createScopedMetadataContext<TPluginMetaData, TFieldMetaData>(
  stateKey: string,
  pluginName: string,
  path: string[]
) {
  const globalContext = createMetadataContext<TPluginMetaData, TFieldMetaData>(
    stateKey,
    pluginName
  );

  return {
    ...globalContext,
    getFieldMetaData: (): TFieldMetaData | undefined =>
      globalContext.getFieldMetaData(path),
    setFieldMetaData: (data: Partial<TFieldMetaData>) =>
      globalContext.setFieldMetaData(path, data),
    removeFieldMetaData: () => globalContext.removeFieldMetaData(path),

    // NEW: Direct access to the DOM refs for this field
    getFieldRefs: (): RefObject<any>[] => {
      const meta = getGlobalStore.getState().getShadowMetadata(stateKey, path);
      if (!meta?.clientActivityState?.elements) return [];
      const refs: RefObject<any>[] = [];
      meta.clientActivityState.elements.forEach((entry: any) => {
        if (entry.domRef?.current) {
          refs.push(entry.domRef);
        }
      });
      return refs;
    },

    getFieldElements: (): HTMLElement[] => {
      const meta = getGlobalStore.getState().getShadowMetadata(stateKey, path);
      if (!meta?.clientActivityState?.elements) return [];
      const elements: HTMLElement[] = [];
      meta.clientActivityState.elements.forEach((entry: any) => {
        if (entry.domRef?.current) {
          elements.push(entry.domRef.current);
        }
      });
      return elements;
    },

    setFieldDisabled: (disabled: boolean) => {
      const meta = getGlobalStore.getState().getShadowMetadata(stateKey, path);
      if (!meta?.clientActivityState?.elements) return;
      meta.clientActivityState.elements.forEach((entry: any) => {
        const el = entry.domRef?.current;
        if (!el) return;
        if ('disabled' in el) {
          el.disabled = disabled;
        } else {
          el.style.pointerEvents = disabled ? 'none' : '';
          el.setAttribute('aria-disabled', String(disabled));
        }
      });
    },
  };
}
// Add this type export - derives from what createScopedMetadataContext returns
export type ScopedMetadataContext<TFieldMetaData = any> = {
  getFieldMetaData: () => TFieldMetaData | undefined;
  setFieldMetaData: (data: Partial<TFieldMetaData>) => void;
  removeFieldMetaData: () => void;
};

// Type for a single plugin's API entry in ValidationWrapper
export type PluginApiEntry<THookData = any, TFieldMetaData = any> = {
  hookData: THookData | undefined;
} & ScopedMetadataContext<TFieldMetaData>;

// Type for the entire plugins API object passed to validation render prop
export type PluginsApi = Record<string, PluginApiEntry>;
type ZodObjOutput<T extends z.ZodObject<any>> = {
  [K in keyof T['shape']]: z.output<T['shape'][K]>;
};
type OutputOf<T extends z.ZodTypeAny> =
  T extends z.ZodObject<any> ? Prettify<ZodObjOutput<T>> : z.output<T>;

function checkMethodNames(methods: MethodMap) {
  for (const name of Object.keys(methods)) {
    if (typeof methods[name] !== 'function')
      throw new TypeError(`Expected a handler for ${name}`);
    if (reservedMethods.has(name)) {
      throw new TypeError(
        `Plugin method $${name} conflicts with a built-in State method`
      );
    }
  }
}

function readMethodPath(selector: (state: any) => unknown): string[] {
  const paths = new WeakMap<object, string[]>();
  function node(path: string[]): object {
    const proxy = new Proxy(
      {},
      {
        get: (_, key) =>
          typeof key === 'string' ? node([...path, key]) : undefined,
      }
    );
    paths.set(proxy, path);
    return proxy;
  }
  const path = paths.get(selector(node([])) as object);
  if (!path) throw new TypeError('A method selector must return a state path');
  return path;
}

// --- EXTRACTED BUILDER TYPES (Solves TS7056 Serialization Error) ---

export type PluginTransformFn<
  TOptions,
  THookReturn,
  TPluginMetaData,
  TFieldMetaData,
> = (
  params: TransformStateParams<
    TOptions,
    THookReturn,
    TPluginMetaData,
    TFieldMetaData,
    any
  >
) => void;

export type PluginUpdateFn<
  TOptions,
  THookReturn,
  TPluginMetaData,
  TFieldMetaData,
> = (
  params: OnUpdateParams<
    TOptions,
    THookReturn,
    TPluginMetaData,
    TFieldMetaData,
    any
  >
) => void;

export type PluginFormUpdateFn<
  TOptions,
  THookReturn,
  TPluginMetaData,
  TFieldMetaData,
> = (
  params: OnFormUpdateParams<
    TOptions,
    THookReturn,
    TPluginMetaData,
    TFieldMetaData,
    any
  >
) => void;

export type PluginFormWrapperFn<
  TOptions,
  THookReturn,
  TPluginMetaData,
  TFieldMetaData,
> = (
  params: FormWrapperParams<
    TOptions,
    THookReturn,
    TPluginMetaData,
    TFieldMetaData,
    any
  >
) => ReactNode;

export type CogsPluginBuilder<
  TName extends string,
  TOptions,
  TPluginMetaData,
  TFieldMetaData,
  THookReturn,
  TChainMethods extends ChainMethodDefinitions,
  HasTransform extends boolean,
  HasUpdate extends boolean,
  HasFormUpdate extends boolean,
  HasMethods extends boolean,
  HasWrapper extends boolean,
  HasInitialState extends boolean,
  TInitialState extends Record<string, unknown> = {},
> = Prettify<
  CogsPlugin<
    TName,
    TOptions,
    THookReturn,
    TPluginMetaData,
    TFieldMetaData,
    TChainMethods,
    TInitialState
  >
> &
  (HasTransform extends true
    ? {}
    : {
        transformState(
          fn: PluginTransformFn<
            TOptions,
            THookReturn,
            TPluginMetaData,
            TFieldMetaData
          >
        ): CogsPluginBuilder<
          TName,
          TOptions,
          TPluginMetaData,
          TFieldMetaData,
          THookReturn,
          TChainMethods,
          true,
          HasUpdate,
          HasFormUpdate,
          HasMethods,
          HasWrapper,
          HasInitialState,
          TInitialState
        >;
      }) &
  (HasUpdate extends true
    ? {}
    : {
        onUpdate(
          fn: PluginUpdateFn<
            TOptions,
            THookReturn,
            TPluginMetaData,
            TFieldMetaData
          >
        ): CogsPluginBuilder<
          TName,
          TOptions,
          TPluginMetaData,
          TFieldMetaData,
          THookReturn,
          TChainMethods,
          HasTransform,
          true,
          HasFormUpdate,
          HasMethods,
          HasWrapper,
          HasInitialState,
          TInitialState
        >;
      }) &
  (HasFormUpdate extends true
    ? {}
    : {
        onFormUpdate(
          fn: PluginFormUpdateFn<
            TOptions,
            THookReturn,
            TPluginMetaData,
            TFieldMetaData
          >
        ): CogsPluginBuilder<
          TName,
          TOptions,
          TPluginMetaData,
          TFieldMetaData,
          THookReturn,
          TChainMethods,
          HasTransform,
          HasUpdate,
          true,
          HasMethods,
          HasWrapper,
          HasInitialState,
          TInitialState
        >;
      }) & {
    at<
      S extends Selection<unknown, string[]>,
      F extends Handlers<ScopedValue<S, 'field'>, TOptions, THookReturn>,
    >(
      selector: PathSelector<TInitialState, S>,

      methods: F &
        NoInfer<CheckMethods<F, ScopedValue<S, 'field'>, TOptions, THookReturn>>
    ): CogsPluginBuilder<
      TName,
      TOptions,
      TPluginMetaData,
      TFieldMetaData,
      THookReturn,
      WithPath<TChainMethods, S, 'field', F>,
      HasTransform,
      HasUpdate,
      HasFormUpdate,
      HasMethods,
      HasWrapper,
      HasInitialState,
      TInitialState
    >;
    at<
      S extends Selection<unknown, string[]>,
      K extends ScopedTarget,
      F extends Handlers<ScopedValue<S, K>, TOptions, THookReturn>,
    >(
      selector: PathSelector<TInitialState, S>,
      target: K & ([ScopedValue<S, K>] extends [never] ? never : unknown),
      methods: F &
        NoInfer<CheckMethods<F, ScopedValue<S, K>, TOptions, THookReturn>>
    ): CogsPluginBuilder<
      TName,
      TOptions,
      TPluginMetaData,
      TFieldMetaData,
      THookReturn,
      WithPath<TChainMethods, S, K, F>,
      HasTransform,
      HasUpdate,
      HasFormUpdate,
      HasMethods,
      HasWrapper,
      HasInitialState,
      TInitialState
    >;
  } & {
    [
      K in Exclude<
        ChainMethodTarget,
        HasMethods extends true
          ? keyof NonNullable<TChainMethods['groups']>
          : never
      >
    ]: <F extends Handlers<TargetValues[K], TOptions, THookReturn>>(
      handlers: F &
        NoInfer<CheckMethods<F, TargetValues[K], TOptions, THookReturn>>
    ) => CogsPluginBuilder<
      TName,
      TOptions,
      TPluginMetaData,
      TFieldMetaData,
      THookReturn,
      TChainMethods & { groups: Record<K, F> },
      HasTransform,
      HasUpdate,
      HasFormUpdate,
      true,
      HasWrapper,
      HasInitialState,
      TInitialState
    >;
  } & (HasWrapper extends true
    ? {}
    : {
        formWrapper(
          fn: PluginFormWrapperFn<
            TOptions,
            THookReturn,
            TPluginMetaData,
            TFieldMetaData
          >
        ): CogsPluginBuilder<
          TName,
          TOptions,
          TPluginMetaData,
          TFieldMetaData,
          THookReturn,
          TChainMethods,
          HasTransform,
          HasUpdate,
          HasFormUpdate,
          HasMethods,
          true,
          HasInitialState,
          TInitialState
        >;
      }) &
  (HasInitialState extends true
    ? {}
    : {
        initialState<TNewState extends Record<string, unknown>>(
          fn: () => TNewState
        ): CogsPluginBuilder<
          TName,
          TOptions,
          TPluginMetaData,
          TFieldMetaData,
          THookReturn,
          TChainMethods,
          HasTransform,
          HasUpdate,
          HasFormUpdate,
          HasMethods,
          HasWrapper,
          true,
          TNewState
        >;
      });

export type CreatePluginStart<
  TName extends string,
  TOptions,
  TPluginMetaData,
  TFieldMetaData,
> = CogsPluginBuilder<
  TName,
  TOptions,
  TPluginMetaData,
  TFieldMetaData,
  never,
  {},
  false,
  false,
  false,
  false,
  false,
  false,
  {}
> & {
  useHook<THookReturn>(
    hookFn: (
      params: UseHookParams<TOptions, TPluginMetaData, TFieldMetaData, any>
    ) => THookReturn
  ): CogsPluginBuilder<
    TName,
    TOptions,
    TPluginMetaData,
    TFieldMetaData,
    THookReturn,
    {},
    false,
    false,
    false,
    false,
    false,
    false,
    {}
  >;
  initialState<TNewState extends Record<string, unknown>>(
    fn: () => TNewState
  ): CogsPluginBuilder<
    TName,
    TOptions,
    TPluginMetaData,
    TFieldMetaData,
    never,
    {},
    false,
    false,
    false,
    false,
    false,
    true,
    TNewState
  >;
};

// --- UPDATED EXPLICIT CONTEXT ---

export function createPluginContext<
  O extends z.ZodTypeAny | undefined = undefined,
  PM extends z.ZodTypeAny | undefined = undefined,
  FM extends z.ZodTypeAny | undefined = undefined,
>(_schemas?: {
  options?: O;
  pluginMetaData?: PM;
  fieldMetaData?: FM;
}): {
  // EXPLICIT RETURN ANNOTATION STOPS TS FROM SERIALIZING
  createPlugin: <TName extends string>(
    name: TName
  ) => CreatePluginStart<
    TName,
    O extends z.ZodTypeAny ? OutputOf<O> : undefined,
    PM extends z.ZodTypeAny ? OutputOf<PM> : unknown,
    FM extends z.ZodTypeAny ? OutputOf<FM> : unknown
  >;
} {
  type Options = O extends z.ZodTypeAny ? OutputOf<O> : undefined;
  type PluginMetaData = PM extends z.ZodTypeAny ? OutputOf<PM> : unknown;
  type FieldMetaData = FM extends z.ZodTypeAny ? OutputOf<FM> : unknown;

  function createPlugin<TName extends string>(name: TName) {
    type Builder<
      THookReturn,
      TChainMethods extends ChainMethodDefinitions,
      HT extends boolean,
      HU extends boolean,
      HFU extends boolean,
      HM extends boolean,
      HW extends boolean,
      HI extends boolean,
      TInitialState extends Record<string, unknown> = {},
    > = CogsPluginBuilder<
      TName,
      Options,
      PluginMetaData,
      FieldMetaData,
      THookReturn,
      TChainMethods,
      HT,
      HU,
      HFU,
      HM,
      HW,
      HI,
      TInitialState
    >;

    const createPluginObject = <
      THookReturn = never,
      TChainMethods extends ChainMethodDefinitions = {},
      TInitialState extends Record<string, unknown> = {},
    >(
      hookFn?: (
        params: UseHookParams<Options, PluginMetaData, FieldMetaData, any>
      ) => THookReturn,
      transformFn?: PluginTransformFn<
        Options,
        THookReturn,
        PluginMetaData,
        FieldMetaData
      >,
      updateHandler?: PluginUpdateFn<
        Options,
        THookReturn,
        PluginMetaData,
        FieldMetaData
      >,
      formUpdateHandler?: PluginFormUpdateFn<
        Options,
        THookReturn,
        PluginMetaData,
        FieldMetaData
      >,
      chainMethods?: TChainMethods,
      initialStateFn?: () => TInitialState,
      wrapperFn?: PluginFormWrapperFn<
        Options,
        THookReturn,
        PluginMetaData,
        FieldMetaData
      >
    ): Prettify<
      CogsPlugin<
        TName,
        Options,
        THookReturn,
        PluginMetaData,
        FieldMetaData,
        TChainMethods,
        TInitialState
      >
    > => {
      return {
        name,
        initialState: initialStateFn,
        useHook: hookFn as any,
        transformState: transformFn as any,
        onUpdate: updateHandler as any,
        onFormUpdate: formUpdateHandler as any,
        formWrapper: wrapperFn as any,
        chainMethods,
      };
    };

    function createBuilder<
      THookReturn = never,
      TChainMethods extends ChainMethodDefinitions = {},
      HasTransform extends boolean = false,
      HasUpdate extends boolean = false,
      HasFormUpdate extends boolean = false,
      HasMethods extends boolean = false,
      HasWrapper extends boolean = false,
      HasInitialState extends boolean = false,
      TInitialState extends Record<string, unknown> = {},
    >(
      hookFn?: (
        params: UseHookParams<Options, PluginMetaData, FieldMetaData, any>
      ) => THookReturn,
      transformFn?: PluginTransformFn<
        Options,
        THookReturn,
        PluginMetaData,
        FieldMetaData
      >,
      updateHandler?: PluginUpdateFn<
        Options,
        THookReturn,
        PluginMetaData,
        FieldMetaData
      >,
      formUpdateHandler?: PluginFormUpdateFn<
        Options,
        THookReturn,
        PluginMetaData,
        FieldMetaData
      >,
      chainMethods?: TChainMethods,
      initialStateFn?: () => TInitialState,
      wrapperFn?: PluginFormWrapperFn<
        Options,
        THookReturn,
        PluginMetaData,
        FieldMetaData
      >
    ): Builder<
      THookReturn,
      TChainMethods,
      HasTransform,
      HasUpdate,
      HasFormUpdate,
      HasMethods,
      HasWrapper,
      HasInitialState,
      TInitialState
    > {
      const plugin = createPluginObject<
        THookReturn,
        TChainMethods,
        TInitialState
      >(
        hookFn,
        transformFn,
        updateHandler,
        formUpdateHandler,
        chainMethods,
        initialStateFn,
        wrapperFn
      );

      const methods = {} as Partial<
        Builder<
          THookReturn,
          TChainMethods,
          HasTransform,
          HasUpdate,
          HasFormUpdate,
          HasMethods,
          HasWrapper,
          HasInitialState,
          TInitialState
        >
      >;

      if (!transformFn) {
        (methods as any).transformState = (
          fn: PluginTransformFn<
            Options,
            THookReturn,
            PluginMetaData,
            FieldMetaData
          >
        ) =>
          createBuilder<
            THookReturn,
            TChainMethods,
            true,
            HasUpdate,
            HasFormUpdate,
            HasMethods,
            HasWrapper,
            HasInitialState,
            TInitialState
          >(
            hookFn,
            fn,
            updateHandler,
            formUpdateHandler,
            chainMethods,
            initialStateFn,
            wrapperFn
          );
      }
      if (!updateHandler) {
        (methods as any).onUpdate = (
          fn: PluginUpdateFn<
            Options,
            THookReturn,
            PluginMetaData,
            FieldMetaData
          >
        ) =>
          createBuilder<
            THookReturn,
            TChainMethods,
            HasTransform,
            true,
            HasFormUpdate,
            HasMethods,
            HasWrapper,
            HasInitialState,
            TInitialState
          >(
            hookFn,
            transformFn,
            fn,
            formUpdateHandler,
            chainMethods,
            initialStateFn,
            wrapperFn
          );
      }
      if (!formUpdateHandler) {
        (methods as any).onFormUpdate = (
          fn: PluginFormUpdateFn<
            Options,
            THookReturn,
            PluginMetaData,
            FieldMetaData
          >
        ) =>
          createBuilder<
            THookReturn,
            TChainMethods,
            HasTransform,
            HasUpdate,
            true,
            HasMethods,
            HasWrapper,
            HasInitialState,
            TInitialState
          >(
            hookFn,
            transformFn,
            updateHandler,
            fn,
            chainMethods,
            initialStateFn,
            wrapperFn
          );
      }
      const withMethods = (definitions: ChainMethodDefinitions) =>
        createBuilder(
          hookFn,
          transformFn,
          updateHandler,
          formUpdateHandler,
          definitions,
          initialStateFn,
          wrapperFn
        );

      for (const target of methodTargets) {
        if (chainMethods?.groups?.[target]) continue;
        (methods as any)[target] = (handlers: MethodMap) => {
          checkMethodNames(handlers);
          return withMethods({
            ...chainMethods,
            groups: { ...chainMethods?.groups, [target]: handlers },
          });
        };
      }
      (methods as any).at = (
        selector: (state: any) => unknown,
        targetOrMethods: ScopedTarget | MethodMap,
        handlers?: MethodMap
      ) => {
        const target =
          typeof targetOrMethods === 'string' ? targetOrMethods : 'field';
        const scoped =
          typeof targetOrMethods === 'string' ? handlers! : targetOrMethods;
        checkMethodNames(scoped);
        const path = readMethodPath(selector);
        return withMethods({
          ...chainMethods,
          paths: [
            ...(chainMethods?.paths ?? []),
            { path, target, methods: scoped },
          ],
        });
      };
      if (!initialStateFn) {
        (methods as any).initialState = <
          TNewState extends Record<string, unknown>,
        >(
          fn: () => TNewState
        ) =>
          createBuilder<
            THookReturn,
            TChainMethods,
            HasTransform,
            HasUpdate,
            HasFormUpdate,
            HasMethods,
            HasWrapper,
            true,
            TNewState
          >(
            hookFn,
            transformFn,
            updateHandler,
            formUpdateHandler,
            chainMethods,
            fn,
            wrapperFn
          );
      }
      if (!wrapperFn) {
        (methods as any).formWrapper = (
          fn: PluginFormWrapperFn<
            Options,
            THookReturn,
            PluginMetaData,
            FieldMetaData
          >
        ) =>
          createBuilder<
            THookReturn,
            TChainMethods,
            HasTransform,
            HasUpdate,
            HasFormUpdate,
            HasMethods,
            true,
            HasInitialState,
            TInitialState
          >(
            hookFn,
            transformFn,
            updateHandler,
            formUpdateHandler,
            chainMethods,
            initialStateFn,
            fn
          );
      }

      return Object.assign(plugin, methods) as Builder<
        THookReturn,
        TChainMethods,
        HasTransform,
        HasUpdate,
        HasFormUpdate,
        HasMethods,
        HasWrapper,
        HasInitialState,
        TInitialState
      >;
    }

    const start = Object.assign(
      createBuilder<never, {}, false, false, false, false, false, false, {}>(),
      {
        useHook<THookReturn>(
          hookFn: (
            params: UseHookParams<Options, PluginMetaData, FieldMetaData, any>
          ) => THookReturn
        ) {
          return createBuilder<
            THookReturn,
            {},
            false,
            false,
            false,
            false,
            false,
            false,
            {}
          >(hookFn);
        },
        initialState<TNewState extends Record<string, unknown>>(
          fn: () => TNewState
        ) {
          return createBuilder<
            never,
            {},
            false,
            false,
            false,
            false,
            false,
            true,
            TNewState
          >(undefined, undefined, undefined, undefined, undefined, fn);
        },
      }
    ) as CreatePluginStart<TName, Options, PluginMetaData, FieldMetaData>;

    return start;
  }

  return { createPlugin };
}
