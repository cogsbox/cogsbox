'use client';
import { useIsomorphicLayoutEffect } from './useIsomorphicLayoutEffect.js';
import { pluginStore } from './pluginStore.js';
import {
  type ChainMethodCallables,
  type ChainMethodContext,
  type ChainMethodDefinitions,
  type ChainMethodTarget,
  type CogsPlugin,
} from './plugins.js';
import {
  createElement,
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FocusEvent,
  type JSX,
  type MutableRefObject,
  type ReactNode,
  type RefObject,
} from 'react';

import {
  transformStateFunc,
  isFunction,
  type GenericObject,
  isArray,
  getDifferences,
  isDeepEqual,
} from './utility.js';
import {
  FormElementWrapper,
  IsolatedComponentWrapper,
  MemoizedCogsItemWrapper,
  ValidationWrapper,
} from './Components.js';
import superjson from 'superjson';
import { v4 as uuidv4 } from 'uuid';

import {
  getGlobalStore,
  shadowStateStore,
  updateShadowTypeInfo,
  ValidationError,
  ValidationSeverity,
  ValidationStatus,
  type ComponentsType,
} from './store.js';
import { useCogsConfig } from './CogsStateClient.js';
import { Operation } from 'fast-json-patch';

import * as z3 from 'zod/v3';

import { runValidation } from './validation.js';
import { ZodType } from 'zod/v4';

export type Prettify<T> = T extends any ? { [K in keyof T]: T[K] } : never;
type IsAny<T> = 0 extends 1 & T ? true : false;

// Removed: SyncInfo is now owned by Shape Plugin

export type ValidationFieldSummary = {
  status: ValidationStatus;
  severity: ValidationSeverity;
  hasErrors: boolean;
  hasWarnings: boolean;
  message: string;
  errors: string[];
  warnings: string[];
  allErrors: Array<ValidationError & { path: string[] }>;
  path: string[];
  getData: () => unknown;
};

type ValidationSummaryArray = ValidationFieldSummary[];

export type FormElementParams<T> = StateObject<T> & {
  $inputProps: {
    ref?: RefObject<any>;
    value?: T extends boolean ? never : T;
    onChange?: (
      event: ChangeEvent<
        HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
      >
    ) => void;
    onBlur?: (
      event: FocusEvent<
        HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
      >
    ) => void;
  };
  status: ValidationStatus;
  severity: ValidationSeverity;
  hasErrors: boolean;
  hasWarnings: boolean;
  allErrors: ValidationError[];
  message: string;
  getData: () => T;
};

export type StateKeys = string;

type CutFunctionType<T> = (
  index?: number,
  options?: { waitForSync?: boolean }
) => StateObject<T>;

export type InferArrayElement<T> =
  NonNullable<T> extends (infer U)[] ? U : never;

export type FormControl<T> = (obj: FormElementParams<T>) => JSX.Element;

export type UpdateArg<S> = S | ((prevState: S) => S);
export type InsertParams<S> =
  | S
  | ((prevState: { state: S; uuid: string }) => S);
export type UpdateType<T> = (payload: UpdateArg<T>) => { synced: () => void };

export type InsertType<T> = (payload: InsertParams<T>, index?: number) => void;
export type InsertTypeObj<T> = (payload: InsertParams<T>) => void;

export type SignalDependency<T = unknown> = {
  $_path: string[];
  $_stateKey: string;
  $get: () => T;
};

type SignalDependencyValue<TDependency> =
  TDependency extends SignalDependency<infer TValue> ? TValue : never;

type SignalDependencyValues<
  TDependencies extends readonly SignalDependency<any>[],
> = {
  [K in keyof TDependencies]: SignalDependencyValue<TDependencies[K]>;
};
export type PerPathFormOptsType<
  TState,
  TPlugins extends readonly CogsPlugin<any, any, any, any, any, any, any>[] =
    [],
> = Omit<FormOptsType, 'formElements'> & {
  formElements?: FormsElementsType<TState, TPlugins>;
};
export type FormOptsType = {
  validation?: {
    hideMessage?: boolean;
    message?: string;

    props?: GenericObject;
    disable?: boolean;
  };

  debounceTime?: number;
  sync?: {
    allowInvalidValues?: boolean; // default: false
  };
};

// Separate type for array-element-specific methods
export type ArrayElementExtras<_TParentArray = unknown> = {
  $cutThis: () => void;
  $_index: number;
};

// EndType - NO $cutThis here, it's purely contextual
export type EndType<
  T,
  TPlugins extends readonly CogsPlugin<any, any, any, any, any, any, any>[] =
    [],
  TPath extends string[] = [],
> = {
  $getPluginMetaData: (pluginName: string) => Record<string, any>;
  $addPluginMetaData: (key: string, data: Record<string, any>) => void;
  $removePluginMetaData: (key: string) => void;
  $setOptions: (options: OptionsType<T>) => void;
  $addZodValidation: (
    errors: ValidationError[],
    source?: 'client' | 'sync_engine' | 'api'
  ) => void;
  $clearZodValidationPaths: (paths: string[][]) => void;
  $clearValidation: (paths?: string[]) => void;
  $applyOperation: (
    operation: UpdateTypeDetail,
    metaData?: Record<string, any>
  ) => void;
  $applyJsonPatch: (patches: any[]) => void;
  $update: UpdateType<T>;
  $_path: string[];
  $_stateKey: string;
  $isolate: {
    (
      renderFn: (state: StateObject<T, TPlugins, TPath>) => ReactNode
    ): JSX.Element;
    (
      dependencies: readonly SignalDependency<any>[],
      renderFn: (state: StateObject<T, TPlugins, TPath>) => ReactNode
    ): JSX.Element;
  };
  $formElement: (
    control: FormControl<T>,
    opts?: PerPathFormOptsType<T, TPlugins>
  ) => JSX.Element;
  $get: () => T;
  $getPluginContext: (pluginName: string) => ChainMethodContext<any, any, T>;
  $derive: <R>(selector: (state: StateObject<T, TPlugins, TPath>) => R) => R;
  $$get: () => JSX.Element;
  $$derive: {
    <R>(selector: (state: T) => R): JSX.Element;
    <const TDependencies extends readonly SignalDependency<any>[], R>(
      dependencies: TDependencies,
      selector: (values: SignalDependencyValues<TDependencies>) => R
    ): JSX.Element;
  };
  // Removed: $_status and $getStatus are now owned by Shape Plugin
  $showValidationErrors: () => string[];
  $validationErrors: {
    (): ValidationSummaryArray;
    <K extends Extract<keyof NonNullable<T>, string>>(
      keys: readonly K[]
    ): ValidationSummaryArray;
  };
  $setValidation: (ctx: string) => void;
  $removeValidation: (ctx: string) => void;
  $isSelected: boolean;
  $setSelected: (value: boolean) => void;
  $toggleSelected: () => void;
  $formInput: {
    setDisabled: (isDisabled: boolean) => void;
    focus: () => void;
    blur: () => void;
    scrollIntoView: (options?: ScrollIntoViewOptions) => void;
    click: () => void;
    selectText: () => void;
  };
  $removeStorage: () => void;
  $setRaw: (value: T) => void;
  // Removed: $sync is now owned by Shape Plugin
  $validationWrapper: ({
    children,
    hideMessage,
  }: {
    children: ReactNode;
    hideMessage?: boolean;
  }) => JSX.Element;
  // Removed: $lastSynced is now owned by Shape Plugin
};

// Helper type for element returned from array methods
export type ArrayElementState<
  TElement,
  TParentArray,
  TPlugins extends readonly CogsPlugin<any, any, any, any, any, any, any>[] =
    [],
  TPath extends string[] = [],
> = StateObject<TElement, TPlugins, [...TPath, string]> &
  ArrayElementExtras<TParentArray>;

export type ArrayEndType<
  TShape extends unknown,
  TPlugins extends readonly CogsPlugin<any, any, any, any, any, any, any>[],
  TPath extends string[] = [],
> = {
  (): TShape;
  (newValue: TShape | ((prev: TShape) => TShape)): void;

  $findWith: <K extends keyof Prettify<InferArrayElement<TShape>>>(
    key: K,
    value: Prettify<InferArrayElement<TShape>>[K]
  ) =>
    | ArrayElementState<
        Prettify<InferArrayElement<TShape>>,
        TShape,
        TPlugins,
        TPath
      >
    | undefined;

  // Returns element WITH $cutThis
  $index: (
    index: number
  ) => ArrayElementState<
    Prettify<InferArrayElement<TShape>>,
    TShape,
    TPlugins,
    TPath
  >;

  $insert: InsertType<Prettify<InferArrayElement<TShape>>>;
  $insertMany: (payload: InferArrayElement<TShape>[]) => void;
  $cut: CutFunctionType<TShape>;
  $cutSelected: () => void;
  $cutByValue: (value: string | number | boolean) => void;
  $toggleByValue: (value: string | number | boolean) => void;

  // Returns array StateObject (chainable)
  $sort: (
    compareFn: (
      a: Prettify<InferArrayElement<TShape>>,
      b: Prettify<InferArrayElement<TShape>>
    ) => number
  ) => StateObject<TShape, TPlugins, TPath>;

  // Callback receives element WITH $cutThis
  $list: (
    callbackfn: (
      setter: ArrayElementState<
        Prettify<InferArrayElement<TShape>>,
        TShape,
        TPlugins,
        TPath
      >,
      index: number,
      arraySetter: StateObject<TShape, TPlugins, TPath>
    ) => void
  ) => any;

  $map: <U>(
    callbackfn: (
      setter: ArrayElementState<
        Prettify<InferArrayElement<TShape>>,
        TShape,
        TPlugins,
        TPath
      >,
      index: number,
      arraySetter: StateObject<TShape, TPlugins, TPath>
    ) => U
  ) => U[];

  $stateFlattenOn: <K extends keyof Prettify<InferArrayElement<TShape>>>(
    field: K
  ) => StateObject<
    InferArrayElement<Prettify<InferArrayElement<TShape>>[K]>[],
    TPlugins,
    [...TPath, string, K & string]
  >;

  $uniqueInsert: (
    payload: InsertParams<Prettify<InferArrayElement<TShape>>>,
    fields?: (keyof Prettify<InferArrayElement<TShape>>)[],
    onMatch?: (existingItem: any) => any
  ) => void;

  // Returns element WITH $cutThis
  $find: (
    callbackfn: (
      value: Prettify<InferArrayElement<TShape>>,
      index: number
    ) => boolean
  ) =>
    | ArrayElementState<
        Prettify<InferArrayElement<TShape>>,
        TShape,
        TPlugins,
        TPath
      >
    | undefined;

  // Returns array StateObject (chainable)
  $filter: (
    callbackfn: (
      value: Prettify<InferArrayElement<TShape>>,
      index: number
    ) => boolean
  ) => StateObject<TShape, TPlugins, TPath>;

  // Returns element WITH $cutThis
  $getSelected: () =>
    | ArrayElementState<
        Prettify<InferArrayElement<TShape>>,
        TShape,
        TPlugins,
        TPath
      >
    | undefined;

  $clearSelected: () => void;
  $getSelectedIndex: () => number;

  // Returns element WITH $cutThis
  $last: () =>
    | ArrayElementState<
        Prettify<InferArrayElement<TShape>>,
        TShape,
        TPlugins,
        TPath
      >
    | undefined;
} & EndType<TShape, TPlugins, TPath>; // NO $cutThis on arrays themselves

export type StateObject<
  T,
  TPlugins extends readonly CogsPlugin<any, any, any, any, any, any, any>[] =
    [],
  TPath extends string[] = [],
> = {
  (): T;
  (newValue: T | ((prev: T) => T)): void;
} & (IsAny<T> extends true
  ? {}
  : [NonNullable<T>] extends [any[]] // <-- Wrap in brackets
    ? ArrayEndType<T, TPlugins, TPath>
    : [NonNullable<T>] extends [Record<string, unknown> | object] // <-- Wrap in brackets
      ? {
          [K in keyof NonNullable<T>]-?: StateObject<
            NonNullable<T>[K],
            TPlugins,
            [...TPath, K & string]
          >;
        }
      : {}) & // Fallback to {} since we intersect EndType below anyway
  EndType<T, TPlugins, TPath> & {
    $toggle: NonNullable<T> extends boolean ? () => void : never;
    $validate: {
      (): { success: boolean; data?: T; error?: any };
      <K extends Extract<keyof NonNullable<T>, string>>(
        keys: readonly K[]
      ): {
        success: boolean;
        results: Array<{
          key: K;
          path: string[];
          success: boolean;
          data?: unknown;
          error?: any;
        }>;
      };
    };
    $_componentId: string | null;
    $getComponents: () => ComponentsType;
    $_initialState: T;
    $updateInitialState: (newState: T | null) => {
      fetchId: (field: keyof NonNullable<T>) => string | number;
    };
    $initializeAndMergeShadowState: (newState: any | null) => void;
    $revertToInitialState: (_obj?: { validationKey?: string }) => T;
    $middleware: (
      middles: ({
        updateLog,
        update,
      }: {
        updateLog: UpdateTypeDetail[] | undefined;
        update: UpdateTypeDetail;
      }) => void
    ) => void;
    $getLocalStorage: (key: string) => LocalStorageData<T> | null;
  } & PluginChainMethodCallables<TPlugins, T, TPath>;
export type CogsUpdate<T extends unknown> = UpdateType<T>;

type UnionToIntersection<T> = (
  T extends any ? (arg: T) => void : never
) extends (arg: infer I) => void
  ? I
  : never;

type PluginChainMethodCallables<
  TPlugins extends readonly CogsPlugin<any, any, any, any, any, any, any>[],
  TValue,
  TPath extends string[],
> = TPlugins extends readonly [
  infer First,
  ...infer Rest extends readonly AnyCogsPlugin[],
]
  ? // Runtime lookup stops at the first plugin with a matching handler.
    PluginChainMethodCallable<First, TValue, TPath> &
      Omit<
        PluginChainMethodCallables<Rest, TValue, TPath>,
        keyof PluginChainMethodCallable<First, TValue, TPath>
      >
  : UnionToIntersection<
      PluginChainMethodCallable<TPlugins[number], TValue, TPath>
    >;

type PluginChainMethodCallable<TPlugin, TValue, TPath extends string[]> =
  TPlugin extends CogsPlugin<any, any, any, any, any, infer TMethods>
    ? ChainMethodCallables<TMethods, TValue, TPath>
    : {};

type EffectiveSetStateArg<
  T,
  UpdateType extends 'update' | 'insert' | 'cut',
> = UpdateType extends 'insert'
  ? T extends any[]
    ? InsertParams<InferArrayElement<T>>
    : never
  : UpdateArg<T>;

type UpdateOptions = {
  updateType: 'insert' | 'cut' | 'update' | 'insert_many';
  validationTrigger?: 'onBlur' | 'onChange' | 'programmatic';
  itemId?: string;
  index?: number;
  metaData?: Record<string, any>;
};
type EffectiveSetState<TStateObject> = (
  newStateOrFunction:
    | EffectiveSetStateArg<TStateObject, 'update'>
    | EffectiveSetStateArg<TStateObject, 'insert'>
    | null,
  path: string[],
  updateObj: UpdateOptions, // Now includes itemId
  validationKey?: string
) => void;

export type UpdateTypeDetail = {
  timeStamp: number;
  stateKey: string;
  updateType: 'update' | 'insert' | 'cut' | 'insert_many';
  path: string[];
  status: 'new' | 'sent' | 'synced';
  oldValue: any;
  newValue: any;
  userId?: number;
  itemId?: string;
  insertAfterId?: string;
  metaData?: Record<string, any>;
};
export type ReactivityType = 'none' | 'component';

// Define the return type of the sync hook locally

type ValidationOptionsType = {
  key?: string;
  zodSchemaV3?: z3.ZodType<any, any, any>;
  zodSchemaV4?: ZodType;
  onBlur?: 'error' | 'warning';
  onChange?: 'error' | 'warning';
  blockSync?: boolean;
};

export type CreateStateOptionsType<
  T extends unknown = unknown,
  TPlugins extends readonly CogsPlugin<any, any, any, any, any, any, any>[] =
    [],
> = {
  formElements?: FormsElementsType<T, TPlugins>;
  validation?: ValidationOptionsType;
  plugins?: TPlugins;
};
export type OptionsType<
  T extends unknown = unknown,
  _TApiParams = never,
> = CreateStateOptionsType & {
  log?: boolean;
  componentId?: string;
  middleware?: ({ update }: { update: UpdateTypeDetail }) => void;

  localStorage?: {
    key: string | ((state: T) => string);
    onChange?: (state: T) => void;
  };

  reactiveType?: ReactivityType;

  defaultState?: T;
};
type ScopedPluginApi<THookReturn, TFieldMetaData> = {
  hookData: THookReturn;
  getFieldMetaData: () => TFieldMetaData | undefined;
  setFieldMetaData: (data: Partial<TFieldMetaData>) => void;
  // Add any other scoped functions or data a plugin might need here
};
export type FormsElementsType<
  TState,
  TPlugins extends readonly CogsPlugin<any, any, any, any, any, any, any>[] =
    [],
> = {
  // These optional, built-in wrappers are unchanged.
  validation?: (options: {
    children: ReactNode;
    status: ValidationStatus;
    severity: ValidationSeverity;
    hasErrors: boolean;
    hasWarnings: boolean;
    allErrors: ValidationError[];
    path: string[];
    message?: string;
    getData?: () => TState;
    plugins: {
      // It maps over the plugins...
      [P in TPlugins[number] as P['name']]: P extends CogsPlugin<
        any,
        any,
        infer THookReturn,
        any,
        infer TFieldMetaData
      >
        ? // ...and provides the scoped API for each one.
          ScopedPluginApi<THookReturn, TFieldMetaData>
        : never;
    };
  }) => ReactNode;
  syncRender?: (options: {
    children: ReactNode;
    time: number;
    data?: TState;
    key?: string;
  }) => ReactNode;
};
const {
  getInitialOptions,
  updateInitialStateGlobal,
  getShadowMetadata,
  setShadowMetadata,
  getShadowValue,
  initializeShadowState,
  initializeAndMergeShadowState,
  updateShadowAtPath,
  insertShadowArrayElement,
  insertManyShadowArrayElements,
  removeShadowArrayElement,
  setInitialStateOptions,
  addPathComponent,
  registerComponent,
  unregisterComponent,
  clearSelectedIndexesForState,
  addStateLog,
  clearSelectedIndex,
  getPluginMetaDataMap,
  setPluginMetaData,
  removePluginMetaData,
} = getGlobalStore.getState();

const { notifyUpdate } = pluginStore.getState();

function getArrayData(stateKey: string, path: string[], meta?: MetaData) {
  const shadowMeta = getShadowMetadata(stateKey, path);
  const isArray = !!shadowMeta?.arrayKeys;

  if (!isArray) {
    const value = getGlobalStore.getState().getShadowValue(stateKey, path);
    return { isArray: false, value, keys: [] };
  }
  const arrayPathKey = path.length > 0 ? path.join('.') : 'root';
  const viewIds = meta?.arrayViews?.[arrayPathKey] ?? shadowMeta.arrayKeys;

  // FIX: If the derived view is empty, return an empty array and keys.
  if (Array.isArray(viewIds) && viewIds.length === 0) {
    return { isArray: true, value: [], keys: [] };
  }

  const value = getGlobalStore
    .getState()
    .getShadowValue(stateKey, path, viewIds);

  return { isArray: true, value, keys: viewIds ?? [] };
}

function findArrayItem(
  array: any[],
  keys: string[],
  predicate: (item: any, index: number) => boolean
): { key: string; index: number; value: any } | null {
  for (let i = 0; i < array.length; i++) {
    if (predicate(array[i], i)) {
      const key = keys[i];
      if (key) {
        return { key, index: i, value: array[i] };
      }
    }
  }
  return null;
}

function setAndMergeOptions(stateKey: string, newOptions: OptionsType<any>) {
  const initialOptions = getInitialOptions(stateKey as string) || {};

  const mergedOptions = {
    ...initialOptions,
    ...newOptions,
  };

  // FIX: Apply the same default onBlur logic here too
  if (
    (mergedOptions.validation?.zodSchemaV4 ||
      mergedOptions.validation?.zodSchemaV3) &&
    !mergedOptions.validation?.onBlur
  ) {
    mergedOptions.validation.onBlur = 'error';
  }

  setInitialStateOptions(stateKey as string, mergedOptions);
}

function setOptions<StateKey, _Opt>({
  stateKey,
  options,
  initialOptionsPart,
}: {
  stateKey: StateKey;
  options?: OptionsType<any>;
  initialOptionsPart: Record<string, any>;
}) {
  const initialOptions = getInitialOptions(stateKey as string) || {};
  const initialOptionsPartState = initialOptionsPart[stateKey as string] || {};

  let mergedOptions = { ...initialOptionsPartState, ...initialOptions };
  let needToAdd = false;

  if (options) {
    const deepMerge = (target: any, source: any) => {
      for (const key in source) {
        if (source.hasOwnProperty(key)) {
          if (
            source[key] != null &&
            target[key] != null &&
            Object.getPrototypeOf(source[key]) === Object.prototype &&
            Object.getPrototypeOf(target[key]) === Object.prototype
          ) {
            if (!isDeepEqual(target[key], source[key])) {
              // Keep the previous options intact so plugins can detect this change.
              target[key] = deepMerge({ ...target[key] }, source[key]);
              needToAdd = true;
            }
          } else {
            if (target[key] !== source[key]) {
              target[key] = source[key];
              needToAdd = true;
            }
          }
        }
      }
      return target;
    };

    mergedOptions = deepMerge(mergedOptions, options);
  }

  // Set default onBlur
  if (mergedOptions.validation) {
    const onBlurProvided =
      options?.validation?.hasOwnProperty('onBlur') ||
      initialOptions?.validation?.hasOwnProperty('onBlur') ||
      initialOptionsPartState?.validation?.hasOwnProperty('onBlur');

    if (!onBlurProvided) {
      mergedOptions.validation = {
        ...mergedOptions.validation,
        onBlur: 'error',
      };
      needToAdd = true;
    }
  }

  if (needToAdd) {
    setInitialStateOptions(stateKey as string, mergedOptions);

    const schemaV4 = mergedOptions.validation?.zodSchemaV4;
    const schemaV3 = mergedOptions.validation?.zodSchemaV3;
    const schemaChanged =
      schemaV4 !== initialOptions?.validation?.zodSchemaV4 ||
      schemaV3 !== initialOptions?.validation?.zodSchemaV3;

    if (schemaChanged && (schemaV4 || schemaV3)) {
      if (schemaV4) {
        updateShadowTypeInfo(stateKey as string, schemaV4, 'zod4');
      } else if (schemaV3) {
        updateShadowTypeInfo(stateKey as string, schemaV3, 'zod3');
      }

      notifyComponents(stateKey as string);
    }
  }

  return mergedOptions;
}
export type PluginData = {
  plugin: CogsPlugin<any, any, any, any, any, any, any>;
  options: any;
  hookData?: any;
};

////////////////////////////////

type AnyCogsPlugin = CogsPlugin<string, any, any, any, any, any, any>;

type ExtractPluginOptions<T> = T extends {
  useHook?: (params: { options: infer O }) => any;
}
  ? O
  : T extends CogsPlugin<string, infer O, any, any, any, any, any>
    ? O
    : never;

type PluginOptionsMap<TPlugins extends readonly AnyCogsPlugin[]> = {
  [K in TPlugins[number] as K['name']]?: ExtractPluginOptions<K>;
};

type ExtractPluginState<T> = T extends {
  initialState?: () => infer S;
}
  ? S extends object
    ? S
    : {}
  : T extends CogsPlugin<string, any, any, any, any, any, infer S>
    ? S extends object
      ? S
      : {}
    : {};

type PluginStates<TPlugins extends readonly AnyCogsPlugin[]> =
  UnionToIntersection<ExtractPluginState<TPlugins[number]>> extends infer S
    ? S extends object
      ? S
      : {}
    : {};

type KnownKeys<T> = string extends keyof T
  ? never
  : number extends keyof T
    ? never
    : symbol extends keyof T
      ? never
      : keyof T;

type MergeInitialState<
  State extends object,
  PluginState extends object,
> = Prettify<
  State & {
    [
      K in keyof PluginState as K extends KnownKeys<State> ? never : K
    ]: PluginState[K];
  }
>;

type CogsFullState<
  State extends object,
  TPlugins extends readonly AnyCogsPlugin[],
> = MergeInitialState<State, PluginStates<TPlugins>>;

type CleanIntersection<T> = T extends object ? { [K in keyof T]: T[K] } : T;

type KeyedKeys<P> = {
  [K in keyof P]-?: NonNullable<P[K]> extends { __key: 'keyed'; map: any }
    ? K
    : never;
}[keyof P];

type PluginOptionEntry<P, StateKey extends PropertyKey> = P extends undefined
  ? never
  : P extends Record<string, any>
    ? Prettify<
        Partial<Pick<P, Exclude<keyof P, KeyedKeys<P>>>> & {
          [
            K in KeyedKeys<P> as StateKey extends keyof NonNullable<P[K]>['map']
              ? NonNullable<P[K]>['map'][StateKey] extends undefined
                ? never
                : keyof NonNullable<P[K]>['map'][StateKey] extends never
                  ? never
                  : K
              : never
          ]: CleanIntersection<
            StateKey extends keyof NonNullable<P[K]>['map']
              ? NonNullable<P[K]>['map'][StateKey]
              : never
          >;
        }
      >
    : P extends object
      ? Partial<P> extends P
        ? Partial<P>
        : P
      : P;

type PluginOptionsForState<PluginOptions, StateKey extends PropertyKey> = {
  [
    PName in keyof PluginOptions as PluginOptions[PName] extends undefined
      ? never
      : PName
  ]?: PluginOptionEntry<PluginOptions[PName], StateKey>;
};

type UseCogsStateOptions<
  StateSlice,
  PluginOptions,
  StateKey extends PropertyKey,
> = Prettify<
  OptionsType<StateSlice, never> &
    PluginOptionsForState<PluginOptions, StateKey>
>;

type CreateCogsStateReturn<
  State extends object,
  TPlugins extends readonly AnyCogsPlugin[],
> = {
  useCogsState: <StateKey extends keyof CogsFullState<State, TPlugins>>(
    stateKey: StateKey,
    options?: UseCogsStateOptions<
      CogsFullState<State, TPlugins>[StateKey],
      PluginOptionsMap<TPlugins>,
      StateKey
    >
  ) => StateObject<CogsFullState<State, TPlugins>[StateKey], TPlugins>;
  setCogsOptionsByKey: <StateKey extends keyof CogsFullState<State, TPlugins>>(
    stateKey: StateKey,
    options: CreateStateOptionsType<
      CogsFullState<State, TPlugins>[StateKey],
      TPlugins
    > &
      Omit<
        OptionsType<CogsFullState<State, TPlugins>[StateKey]>,
        keyof CreateStateOptionsType
      >
  ) => void;
  setCogsOptions: (
    globalOptions: CreateStateOptionsType<unknown, TPlugins> &
      Omit<OptionsType<unknown>, keyof CreateStateOptionsType>
  ) => void;
};

export const createCogsState = <
  State extends object,
  const TPlugins extends readonly CogsPlugin<
    string,
    any,
    any,
    any,
    any,
    any,
    any
  >[] = [],
>(
  initialState: State,
  opt?: {
    plugins?: TPlugins;
    formElements?: FormsElementsType<State, TPlugins>;
    validation?: ValidationOptionsType;
  }
): CreateCogsStateReturn<State, TPlugins> => {
  type PluginOptions = PluginOptionsMap<TPlugins>;

  type FullState = CogsFullState<State, TPlugins>;
  const pluginState: Record<string, unknown> = {};
  if (opt?.plugins) {
    for (const plugin of opt.plugins) {
      if (typeof plugin.initialState === 'function') {
        Object.assign(pluginState, plugin.initialState());
      }
    }
  }

  const mergedInitialState = { ...pluginState, ...initialState } as FullState;

  const [statePart, initialOptionsPart] =
    transformStateFunc<FullState>(mergedInitialState);

  pluginStore
    .getState()
    .setRegisteredPlugins(opt?.plugins ?? [], Object.keys(statePart));

  Object.keys(statePart).forEach((key) => {
    let mergedOptions: any = {};

    if (opt?.formElements) {
      mergedOptions.formElements = opt.formElements;
    }

    mergedOptions.validation = {
      onBlur: 'error',
      ...opt?.validation,
    };

    const existingGlobalOptions = getInitialOptions(key);

    const finalOptions = existingGlobalOptions
      ? {
          ...existingGlobalOptions,
          formElements: opt?.formElements,
          validation: {
            ...existingGlobalOptions.validation,
            ...mergedOptions.validation,
          },
        }
      : mergedOptions;

    if (Object.keys(finalOptions).length > 0) {
      setInitialStateOptions(key, finalOptions);
    }
  });

  Object.keys(statePart).forEach((key) => {
    initializeShadowState(key, (statePart as Record<string, unknown>)[key]);
  });
  type StateKeys = keyof FullState;

  type StateSlice<StateKey extends StateKeys> = FullState[StateKey];

  const useCogsState = <StateKey extends StateKeys>(
    stateKey: StateKey,
    options?: Prettify<
      OptionsType<StateSlice<StateKey>, never> &
        PluginOptionsForState<PluginOptions, StateKey>
    >
  ): StateObject<StateSlice<StateKey>, TPlugins> => {
    const [componentId] = useState(options?.componentId ?? uuidv4());

    const currentOptions = setOptions({
      stateKey,
      options,
      initialOptionsPart,
    });

    const optionsRef = useRef(currentOptions);
    optionsRef.current = currentOptions;

    const thiState =
      getShadowValue(stateKey as string, []) ||
      (statePart as Record<string, unknown>)[stateKey as string];

    const updater = useCogsStateFn<StateSlice<StateKey>>(thiState, {
      stateKey: stateKey as string,
      componentId,
      localStorage: options?.localStorage,
      middleware: options?.middleware,
      reactiveType: options?.reactiveType,
      defaultState: options?.defaultState as any,
    });

    useIsomorphicLayoutEffect(() => {
      pluginStore
        .getState()
        .setPluginOptionsForState(
          stateKey as string,
          options ?? optionsRef.current
        );
    }, [stateKey, options]);

    useIsomorphicLayoutEffect(() => {
      return pluginStore
        .getState()
        .registerStateHandler(stateKey as string, updater as any);
    }, [stateKey, updater]);

    useIsomorphicLayoutEffect(() => {
      const validation = getInitialOptions(stateKey as string)?.validation;
      if (validation?.zodSchemaV4) {
        updateShadowTypeInfo(
          stateKey as string,
          validation.zodSchemaV4,
          'zod4'
        );
      } else if (validation?.zodSchemaV3) {
        updateShadowTypeInfo(
          stateKey as string,
          validation.zodSchemaV3,
          'zod3'
        );
      }
    });

    return updater as StateObject<StateSlice<StateKey>, TPlugins>;
  };

  function setCogsOptionsByKey<StateKey extends StateKeys>(
    stateKey: StateKey,
    options: CreateStateOptionsType<StateSlice<StateKey>, TPlugins> &
      Omit<OptionsType<StateSlice<StateKey>>, keyof CreateStateOptionsType>
  ) {
    setOptions({ stateKey, options, initialOptionsPart } as any);

    if (options.localStorage) {
      loadAndApplyLocalStorage(stateKey as string, options);
    }
    if (options.formElements) {
      const currentPlugins = pluginStore
        .getState()
        .getRegisteredPluginsForState(stateKey as string);

      const updatedPlugins = currentPlugins.map((plugin) => {
        // Use `options.formElements` as the source
        if (options.formElements!.hasOwnProperty(plugin.name)) {
          return {
            ...plugin,
            formWrapper: (options.formElements as any)[plugin.name],
          };
        }
        return plugin;
      });

      pluginStore
        .getState()
        .setRegisteredPlugins(updatedPlugins as any, [stateKey as string]);
    }
    notifyComponents(stateKey as string);
  }
  function setCogsOptions(
    // The type allows any valid options, but uses a generic `unknown` for the
    // state type because it applies to multiple different state shapes.
    // The `TPlugins` generic is correctly preserved.
    globalOptions: CreateStateOptionsType<unknown, TPlugins> &
      Omit<OptionsType<unknown>, keyof CreateStateOptionsType>
  ) {
    // Get all the state keys that this instance manages
    const allStateKeys = Object.keys(statePart) as StateKeys[];

    // Loop through every state key and apply the provided options
    allStateKeys.forEach((key) => {
      // We use `as any` here because we are intentionally applying a single
      // generic options object to many differently-typed state slices.
      // The internal logic of setCogsOptionsByKey handles the merging correctly.
      setCogsOptionsByKey(key, globalOptions as any);
    });
  }

  return {
    useCogsState,
    setCogsOptionsByKey,
    setCogsOptions,
  } as CreateCogsStateReturn<State, TPlugins>;
};

const saveToLocalStorage = <T,>(
  state: T,
  thisKey: string,
  currentInitialOptions: any,
  sessionId?: string,
  lastSyncedWithServer?: number
) => {
  if (currentInitialOptions?.log) {
    console.log(
      'saving to localstorage',
      thisKey,
      currentInitialOptions.localStorage?.key,
      sessionId
    );
  }

  const key = isFunction(currentInitialOptions?.localStorage?.key)
    ? currentInitialOptions.localStorage?.key(state)
    : currentInitialOptions?.localStorage?.key;

  if (key && sessionId) {
    const storageKey = `${sessionId}-${thisKey}-${key}`;

    // Get existing data to preserve lastSyncedWithServer if not explicitly updating it
    let existingLastSynced: number | undefined;
    try {
      const existing = loadFromLocalStorage(storageKey);
      existingLastSynced = existing?.lastSyncedWithServer;
    } catch {
      // Ignore errors, will use undefined
    }
    const data: LocalStorageData<T> = {
      state,
      lastUpdated: Date.now(),
      lastSyncedWithServer: lastSyncedWithServer ?? existingLastSynced,
    };

    // Use SuperJSON serialize to get the json part only
    const superJsonResult = superjson.serialize(data);
    window.localStorage.setItem(
      storageKey,
      JSON.stringify(superJsonResult.json)
    );
  }
};

const loadFromLocalStorage = (localStorageKey: string) => {
  if (!localStorageKey) return null;

  try {
    const storedData = window.localStorage.getItem(localStorageKey);
    if (!storedData) return null;

    // Parse the json part back normally
    const parsedData = JSON.parse(storedData);

    return parsedData;
  } catch (error) {
    console.error('Error loading from localStorage:', error);
    return null;
  }
};

const removeFromLocalStorage = (localStorageKey?: string) => {
  if (!localStorageKey) return;

  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(localStorageKey);
    }
  } catch (error) {
    console.error('Error removing from localStorage:', error);
  }
};
const loadAndApplyLocalStorage = (stateKey: string, options: any) => {
  const currentState = getShadowValue(stateKey, []);
  const { sessionId } = useCogsConfig();
  const localkey = isFunction(options?.localStorage?.key)
    ? options.localStorage.key(currentState)
    : options?.localStorage?.key;

  if (localkey && sessionId) {
    const localData = loadFromLocalStorage(
      `${sessionId}-${stateKey}-${localkey}`
    );

    if (
      localData &&
      localData.lastUpdated > (localData.lastSyncedWithServer || 0)
    ) {
      notifyComponents(stateKey);
      return true;
    }
  }
  return false;
};

type LocalStorageData<T> = {
  state: T;
  lastUpdated: number;
  lastSyncedWithServer?: number;
};

const notifyComponents = (thisKey: string) => {
  const stateEntry = getShadowMetadata(thisKey, []);
  if (!stateEntry) return;

  // Batch component updates
  const updates = new Set<() => void>();
  stateEntry?.components?.forEach((component) => {
    if (component.reactiveType !== 'none') {
      updates.add(() => component.forceUpdate());
    }
  });

  // Schedule updates in the next tick to allow batching
  queueMicrotask(() => {
    updates.forEach((update) => update());
  });
};

// 5. Batch queue
let updateBatchQueue: any[] = [];
let isFlushScheduled = false;

function scheduleFlush() {
  if (!isFlushScheduled) {
    isFlushScheduled = true;
    queueMicrotask(() => {
      flushQueue();
    });
  }
}

// 2. Update signals
function updateSignals(shadowMeta: any, displayValue: any) {
  if (!shadowMeta?.signals?.length) return;

  shadowMeta.signals.forEach(
    ({ parentId, position, effect, dependencies }: any) => {
      const parent = document.querySelector(`[data-parent-id="${parentId}"]`);
      if (!parent) return;

      const childNodes = Array.from(parent.childNodes);
      if (!childNodes[position]) return;

      const effectInput = dependencies?.length
        ? dependencies.map(({ stateKey, path }: SignalPathDependency) =>
            getShadowValue(stateKey, path)
          )
        : displayValue;

      let finalDisplayValue = effectInput;
      if (effect && effectInput !== null) {
        try {
          finalDisplayValue = new Function(
            'state',
            `return (${effect})(state)`
          )(effectInput);
        } catch (err) {
          console.error('Error evaluating effect function:', err);
        }
      }

      if (finalDisplayValue !== null && typeof finalDisplayValue === 'object') {
        finalDisplayValue = JSON.stringify(finalDisplayValue);
      }

      childNodes[position].textContent = String(finalDisplayValue ?? '');
    }
  );
}

function getComponentNotifications(
  stateKey: string,
  path: string[],
  result: any
): Set<any> {
  const rootMeta = getShadowMetadata(stateKey, []);

  if (!rootMeta?.components) {
    return new Set();
  }

  const componentsToNotify = new Set<any>();

  // --- PASS 1: Notify specific subscribers based on update type ---

  if (result.type === 'update') {
    // --- Bubble-up Notification ---
    // An update to `user.address.street` notifies listeners of `street`, `address`, and `user`.
    let currentPath = [...path];
    while (true) {
      const pathMeta = getShadowMetadata(stateKey, currentPath);

      if (pathMeta?.pathComponents) {
        pathMeta.pathComponents.forEach((componentId: string) => {
          const component = rootMeta.components?.get(componentId);
          // NEW: Add component to the set instead of calling forceUpdate()
          if (component && component.reactiveType !== 'none') {
            componentsToNotify.add(component);
          }
        });
      }

      if (currentPath.length === 0) break;
      currentPath.pop(); // Go up one level
    }

    // --- Deep Object Change Notification ---
    // If the new value is an object, notify components subscribed to sub-paths that changed.
    if (
      result.newValue &&
      typeof result.newValue === 'object' &&
      !isArray(result.newValue)
    ) {
      const changedSubPaths = getDifferences(result.newValue, result.oldValue);

      changedSubPaths.forEach((subPathString: string) => {
        const subPath = subPathString.split('.');
        const fullSubPath = [...path, ...subPath];
        const subPathMeta = getShadowMetadata(stateKey, fullSubPath);

        if (subPathMeta?.pathComponents) {
          subPathMeta.pathComponents.forEach((componentId: string) => {
            const component = rootMeta.components?.get(componentId);
            // NEW: Add component to the set
            if (component && component.reactiveType !== 'none') {
              componentsToNotify.add(component);
            }
          });
        }
      });
    }
  } else if (
    result.type === 'insert' ||
    result.type === 'cut' ||
    result.type === 'insert_many'
  ) {
    // This path is the array itself (e.g., ['pets'])
    const parentArrayPath = result.type === 'insert' ? path : path.slice(0, -1);

    // --- FIX: ADD BUBBLE-UP LOGIC HERE ---
    // Start from the array's path and go up to the root
    let currentPath = [...parentArrayPath];
    while (true) {
      const pathMeta = getShadowMetadata(stateKey, currentPath);

      if (pathMeta?.pathComponents) {
        pathMeta.pathComponents.forEach((componentId) => {
          const component = rootMeta.components?.get(componentId);
          if (component) {
            componentsToNotify.add(component);
          }
        });
      }

      if (currentPath.length === 0) break;
      currentPath.pop(); // Go up one level
    }
    // --- END FIX ---
  }

  return componentsToNotify;
}

function handleUpdate(
  stateKey: string,
  path: string[],
  payload: any
): { type: 'update'; oldValue: any; newValue: any; shadowMeta: any } | null {
  // ✅ FIX: Get the old value before the update.
  const oldValue = getGlobalStore.getState().getShadowValue(stateKey, path);

  const newValue = isFunction(payload) ? payload(oldValue) : payload;
  if (isDeepEqual(oldValue, newValue)) {
    return null; // <-- Abort the update
  }

  updateShadowAtPath(stateKey, path, newValue);

  // Return the metadata of the node *after* the update.
  const newShadowMeta = getShadowMetadata(stateKey, path);

  return {
    type: 'update',
    oldValue: oldValue,
    newValue,
    shadowMeta: newShadowMeta,
  };
}
function handleInsertMany(
  stateKey: string,
  path: string[],
  payload: any[]
): {
  type: 'insert_many';
  count: number;
  shadowMeta: any;
  path: string[];
} {
  insertManyShadowArrayElements(stateKey, path, payload);

  const updatedMeta = getShadowMetadata(stateKey, path);

  return {
    type: 'insert_many',
    count: payload.length,
    shadowMeta: updatedMeta,
    path: path,
  };
}
function handleInsert(
  stateKey: string,
  path: string[],
  payload: any,
  index?: number,
  itemId?: string
): {
  type: 'insert';
  newValue: any;
  shadowMeta: any;
  path: string[];
  itemId: string;
  insertAfterId?: string;
} {
  let newValue;

  if (isFunction(payload)) {
    const { value: currentValue } = getScopedData(stateKey, path);
    newValue = payload({ state: currentValue });
  } else {
    newValue = payload;
  }

  // Pass itemId to insertShadowArrayElement
  const actualItemId = insertShadowArrayElement(
    stateKey,
    path,
    newValue,
    index,
    itemId
  );
  const updatedMeta = getShadowMetadata(stateKey, path);

  let insertAfterId: string | undefined;
  if (updatedMeta?.arrayKeys && index !== undefined && index > 0) {
    insertAfterId = updatedMeta.arrayKeys[index - 1];
  }

  return {
    type: 'insert',
    newValue,
    shadowMeta: updatedMeta,
    path: path,
    itemId: actualItemId,
    insertAfterId: insertAfterId,
  };
}

function handleCut(
  stateKey: string,
  path: string[]
): { type: 'cut'; oldValue: any; parentPath: string[] } {
  const parentArrayPath = path.slice(0, -1);
  const oldValue = getShadowValue(stateKey, path);
  removeShadowArrayElement(stateKey, path);
  return { type: 'cut', oldValue: oldValue, parentPath: parentArrayPath };
}

function flushQueue() {
  // Release this batch before invoking callbacks, including callbacks that throw
  // or enqueue another update.
  const batch = updateBatchQueue;
  updateBatchQueue = [];
  isFlushScheduled = false;
  const allComponentsToNotify = new Set<any>();
  const signalUpdates: { shadowMeta: any; displayValue: any }[] = [];

  const logsToAdd: UpdateTypeDetail[] = [];

  for (const item of batch) {
    if (item.status && item.updateType) {
      logsToAdd.push(item as UpdateTypeDetail);
      continue;
    }

    const result = item;

    const displayValue = result.type === 'cut' ? null : result.newValue;
    if (result.shadowMeta?.signals?.length > 0) {
      signalUpdates.push({ shadowMeta: result.shadowMeta, displayValue });
    }

    const componentNotifications = getComponentNotifications(
      result.stateKey,
      result.path,
      result
    );

    componentNotifications.forEach((component) => {
      allComponentsToNotify.add(component);
    });
  }

  if (logsToAdd.length > 0) {
    addStateLog(logsToAdd);
  }

  signalUpdates.forEach(({ shadowMeta, displayValue }) => {
    updateSignals(shadowMeta, displayValue);
  });

  allComponentsToNotify.forEach((component) => {
    component.forceUpdate();
  });
}
function createEffectiveSetState<T>(
  thisKey: string,
  sessionId: string | undefined,
  latestInitialOptionsRef: MutableRefObject<OptionsType<T> | null>
): EffectiveSetState<T> {
  return (newStateOrFunction, path, updateObj) => {
    executeUpdate(thisKey, path, newStateOrFunction, updateObj);
  };

  function executeUpdate(
    stateKey: string,
    path: string[],
    payload: any,
    options: UpdateOptions // Now includes itemId
  ) {
    let result: any;
    switch (options.updateType) {
      case 'update':
        result = handleUpdate(stateKey, path, payload);
        break;
      case 'insert':
        result = handleInsert(
          stateKey,
          path,
          payload,
          options.index,
          options.itemId
        );
        break;
      case 'insert_many':
        result = handleInsertMany(stateKey, path, payload);
        break;
      case 'cut':
        result = handleCut(stateKey, path);
        break;
    }

    if (result === null) {
      return;
    }
    result.stateKey = stateKey;
    result.path = path;
    updateBatchQueue.push(result);
    scheduleFlush();

    const newUpdate: UpdateTypeDetail = {
      timeStamp: Date.now(),
      stateKey,
      path,
      updateType: options.updateType,
      status: 'new',
      oldValue: result.oldValue,
      newValue: result.newValue ?? null,
      itemId: result.itemId,
      insertAfterId: result.insertAfterId,
      metaData: options.metaData,
    };

    updateBatchQueue.push(newUpdate);

    if (result.newValue !== undefined) {
      saveToLocalStorage(
        result.newValue,
        stateKey,
        latestInitialOptionsRef.current,
        sessionId
      );
    }

    if (latestInitialOptionsRef.current?.middleware) {
      latestInitialOptionsRef.current.middleware({ update: newUpdate });
    }
    runValidation(newUpdate, options.validationTrigger || 'programmatic');
    notifyUpdate(newUpdate);
  }
}

export function useCogsStateFn<
  TStateObject extends unknown,
  const TPlugins extends readonly CogsPlugin<
    any,
    any,
    any,
    any,
    any,
    any,
    any
  >[] = [],
>(
  stateObject: TStateObject,
  {
    stateKey,
    localStorage,
    formElements,
    reactiveType,
    componentId,
    defaultState,
  }: {
    stateKey?: string;
    componentId?: string;
    defaultState?: TStateObject;
  } & OptionsType<TStateObject> = {}
): StateObject<TStateObject, TPlugins> {
  const [, forceUpdate] = useState({}); //this is the key to reactivity
  const { sessionId } = useCogsConfig();
  const [noStateKey] = useState(!stateKey);
  const [thisKey] = useState(stateKey ?? uuidv4());
  const componentIdRef = useRef(componentId ?? uuidv4());
  const ownedStoreGeneration = useRef(0);
  const latestInitialOptionsRef = useRef<OptionsType<TStateObject> | null>(
    null
  );
  latestInitialOptionsRef.current = (getInitialOptions(thisKey as string) ??
    null) as OptionsType<TStateObject> | null;

  const resolveInitialState = useCallback(
    (
      overrideOptions?: OptionsType<TStateObject>
    ): {
      value: TStateObject;
      source: 'default' | 'localStorage';
      timestamp: number;
    } => {
      const optionsToUse = overrideOptions
        ? { ...getInitialOptions(thisKey as string), ...overrideOptions }
        : getInitialOptions(thisKey as string);

      const currentOptions = optionsToUse;
      const finalDefaultState =
        currentOptions?.defaultState !== undefined
          ? currentOptions.defaultState
          : defaultState !== undefined
            ? defaultState
            : stateObject;

      // Check localStorage
      if (currentOptions?.localStorage?.key && sessionId) {
        const localKey = isFunction(currentOptions.localStorage.key)
          ? currentOptions.localStorage.key(finalDefaultState)
          : currentOptions.localStorage.key;

        const localData = loadFromLocalStorage(
          `${sessionId}-${thisKey}-${localKey}`
        );

        if (localData) {
          return {
            value: localData.state,
            source: 'localStorage',
            timestamp: localData.lastUpdated,
          };
        }
      }

      // Use default state
      return {
        value: finalDefaultState as TStateObject,
        source: 'default',
        timestamp: Date.now(),
      };
    },
    [thisKey, defaultState, stateObject, sessionId]
  );

  // Resolve defaults and hydration once, before registering this consumer.
  // Later consumers attach to the live tree instead of rebuilding it.
  useIsomorphicLayoutEffect(() => {
    if (noStateKey) {
      if (!(thisKey in getGlobalStore.getState().initialStateGlobal)) {
        updateInitialStateGlobal(thisKey, stateObject);
      }
      setAndMergeOptions(thisKey as string, {
        formElements,
        defaultState,
        localStorage,
        middleware: latestInitialOptionsRef.current?.middleware,
      });
    }

    const options = getInitialOptions(thisKey as string);
    const existingRoot = getGlobalStore.getState().getShadowNode(thisKey, []);

    if (!existingRoot?._meta?.hookInitialized) {
      const { value: resolvedState, source } = resolveInitialState();
      if (
        !existingRoot ||
        noStateKey ||
        source === 'localStorage' ||
        options?.defaultState !== undefined ||
        defaultState !== undefined
      ) {
        initializeShadowState(thisKey, resolvedState);
      }
      setShadowMetadata(thisKey, [], { hookInitialized: true });
    }

    const features = {
      localStorageEnabled: !!options?.localStorage?.key,
    };

    setShadowMetadata(thisKey, [], {
      features,
    });

    if (options?.defaultState !== undefined || defaultState !== undefined) {
      const finalDefaultState =
        options?.defaultState !== undefined
          ? options.defaultState
          : defaultState;
      if (options?.defaultState === undefined) {
        setAndMergeOptions(thisKey as string, {
          defaultState: finalDefaultState,
        });
      }
    }

    const validation = getInitialOptions(thisKey as string)?.validation;
    if (validation?.zodSchemaV4) {
      updateShadowTypeInfo(thisKey as string, validation.zodSchemaV4, 'zod4');
    } else if (validation?.zodSchemaV3) {
      updateShadowTypeInfo(thisKey as string, validation.zodSchemaV3, 'zod3');
    }
  }, [thisKey]);

  useEffect(() => {
    notifyComponents(thisKey);
  }, [thisKey]);

  useIsomorphicLayoutEffect(() => {
    const componentKey = `${thisKey}////${componentIdRef.current}`;

    registerComponent(thisKey, componentKey, {
      forceUpdate: () => forceUpdate({}),
      reactiveType: reactiveType ?? 'component',
      paths: new Set(),
    });

    forceUpdate({});
    return () => {
      unregisterComponent(thisKey, componentKey);
    };
  }, [thisKey, reactiveType]);

  useEffect(() => {
    if (!noStateKey) return;
    const generation = ++ownedStoreGeneration.current;
    return () => {
      // StrictMode reconnects effects immediately. Only destroy an owned store
      // when this cleanup was not followed by another setup.
      queueMicrotask(() => {
        if (ownedStoreGeneration.current !== generation) return;
        // Generated keys belong to this hook; named shared state persists.
        shadowStateStore.delete(thisKey);
        shadowStateStore.delete(`[${thisKey}`);
        updateBatchQueue = updateBatchQueue.filter(
          (item) => item.stateKey !== thisKey
        );
        const current = getGlobalStore.getState();
        for (const key of current.pathSubscribers.keys()) {
          if (key === thisKey || key.startsWith(thisKey + '.')) {
            current.pathSubscribers.delete(key);
          }
        }
        getGlobalStore.setState((state) => {
          const initialStateGlobal = { ...state.initialStateGlobal };
          const initialStateOptions = { ...state.initialStateOptions };
          const stateLog = new Map(state.stateLog);
          const selectedIndicesMap = new Map(state.selectedIndicesMap);
          delete initialStateGlobal[thisKey];
          delete initialStateOptions[thisKey];
          stateLog.delete(thisKey);
          for (const key of selectedIndicesMap.keys()) {
            if (key === thisKey || key.startsWith(thisKey + '.')) {
              selectedIndicesMap.delete(key);
            }
          }
          return {
            initialStateGlobal,
            initialStateOptions,
            stateLog,
            selectedIndicesMap,
          };
        });
      });
    };
  }, [noStateKey, thisKey]);

  const effectiveSetState = createEffectiveSetState(
    thisKey,

    sessionId,
    latestInitialOptionsRef
  );

  if (
    !noStateKey &&
    !(thisKey in getGlobalStore.getState().initialStateGlobal)
  ) {
    updateInitialStateGlobal(thisKey, stateObject);
  }

  const updaterFinal = useMemo(() => {
    const handler = createProxyHandler<TStateObject, TPlugins>(
      thisKey,
      effectiveSetState,
      componentIdRef.current,
      sessionId
    );

    return handler;
  }, [thisKey, sessionId]);

  return updaterFinal;
}

type MetaData = {
  // Map array paths to their filtered/sorted ID order
  arrayViews?: {
    [arrayPath: string]: string[]; // e.g. { "todos": ["id:xxx", "id:yyy"], "todos.id:xxx.subtasks": ["id:aaa"] }
  };
  transforms?: Array<{
    type: 'filter' | 'sort';
    fn: Function;
    path: string[]; // Which array this transform applies to
  }>;
};

const applyTransforms = (
  stateKey: string,
  path: string[],
  meta?: MetaData
): string[] => {
  let ids = getShadowMetadata(stateKey, path)?.arrayKeys || [];
  const transforms = meta?.transforms;
  if (!transforms || transforms.length === 0) {
    return ids;
  }

  // Apply each transform using just IDs
  for (const transform of transforms) {
    if (
      transform.path.length !== path.length ||
      transform.path.some((segment, index) => segment !== path[index])
    )
      continue;

    if (transform.type === 'filter') {
      const filtered: any[] = [];
      ids.forEach((id, index) => {
        const value = getShadowValue(stateKey, [...path, id]);

        if (transform.fn(value, index)) {
          filtered.push(id);
        }
      });
      ids = filtered;
    } else if (transform.type === 'sort') {
      // A sorted view must never reorder the source array keys.
      ids = [...ids].sort((a, b) => {
        const aValue = getShadowValue(stateKey, [...path, a]);
        const bValue = getShadowValue(stateKey, [...path, b]);
        return transform.fn(aValue, bValue);
      });
    }
  }

  return ids;
};
const registerComponentDependency = (
  stateKey: string,
  componentId: string,
  dependencyPath: string[]
) => {
  const fullComponentId = `${stateKey}////${componentId}`;

  const rootMeta = getShadowMetadata(stateKey, []);
  const component = rootMeta?.components?.get(fullComponentId);

  if (!component || component.reactiveType === 'none') {
    return;
  }

  addPathComponent(stateKey, dependencyPath, fullComponentId);
};
const notifySelectionComponents = (
  stateKey: string,
  parentPath: string[],
  currentSelected?: string | undefined
) => {
  const rootMeta = getShadowMetadata(stateKey, []);
  getShadowMetadata(stateKey, [
    ...parentPath,
    'getSelected',
  ])?.pathComponents?.forEach((componentId) => {
    const thisComp = rootMeta?.components?.get(componentId);
    thisComp?.forceUpdate();
  });

  const parentMeta = getShadowMetadata(stateKey, parentPath);
  for (let arrayKey of parentMeta?.arrayKeys || []) {
    const key = arrayKey + '.selected';
    const selectedItem = getShadowMetadata(stateKey, key.split('.').slice(1));
    if (arrayKey == currentSelected) {
      selectedItem?.pathComponents?.forEach((componentId) => {
        const thisComp = rootMeta?.components?.get(componentId);
        thisComp?.forceUpdate();
      });
    }
  }
};
function getScopedData(stateKey: string, path: string[], meta?: MetaData) {
  const shadowMeta = getShadowMetadata(stateKey, path);
  const arrayPathKey = path.length > 0 ? path.join('.') : 'root';
  const arrayKeys = meta?.arrayViews?.[arrayPathKey];

  // FIX: If the derived view is empty, return an empty array directly.
  if (Array.isArray(arrayKeys) && arrayKeys.length === 0) {
    return {
      shadowMeta,
      value: [],
      arrayKeys: shadowMeta?.arrayKeys,
    };
  }

  const value = getShadowValue(stateKey, path, arrayKeys);

  return {
    shadowMeta,
    value,
    arrayKeys: shadowMeta?.arrayKeys,
  };
}

function valueKind(value: unknown) {
  if (Array.isArray(value)) return 'array';
  if (value !== null && typeof value === 'object') return 'object';
  const kind = typeof value;
  return kind === 'string' || kind === 'number' || kind === 'boolean'
    ? kind
    : 'primitive';
}

function matchesTarget(
  target: ChainMethodTarget,
  kind: ReturnType<typeof valueKind>
) {
  return (
    target === 'field' ||
    target === 'root' ||
    target === kind ||
    (target === 'primitive' && kind !== 'object' && kind !== 'array')
  );
}

function resolveMethod(
  defs: ChainMethodDefinitions,
  name: string,
  path: string[],
  value: unknown
) {
  const { paths, groups } = defs;
  const kind = valueKind(value);
  if (paths) {
    for (let i = paths.length - 1; i >= 0; i--) {
      const scope = paths[i]!;
      if (
        Object.hasOwn(scope.methods, name) &&
        matchesTarget(scope.target, kind) &&
        scope.path.length === path.length &&
        scope.path.every((key, index) => key === '$' || key === path[index])
      ) {
        return { handler: scope.methods[name]!, target: scope.target };
      }
    }
  }
  if (!groups) return;
  const lookup = (target: ChainMethodTarget) => {
    const methods = groups[target];
    if (methods && Object.hasOwn(methods, name)) {
      return { handler: methods[name]!, target };
    }
  };
  return (
    (path.length === 0 ? lookup('root') : undefined) ??
    lookup(kind) ??
    (matchesTarget('primitive', kind) ? lookup('primitive') : undefined) ??
    lookup('field')
  );
}

function getFieldRefsForPath(stateKey: string, path: string[]) {
  const meta = getGlobalStore.getState().getShadowMetadata(stateKey, path);
  if (!meta?.clientActivityState?.elements) return [];
  const refs: RefObject<any>[] = [];
  meta.clientActivityState.elements.forEach((entry: any) => {
    if (entry.domRef?.current) refs.push(entry.domRef);
  });
  return refs;
}

function getFieldElementsForPath(stateKey: string, path: string[]) {
  const refs = getFieldRefsForPath(stateKey, path);
  return refs.map((ref) => ref.current).filter(Boolean);
}

function setFieldDisabledForPath(
  stateKey: string,
  path: string[],
  disabled: boolean
) {
  getFieldElementsForPath(stateKey, path).forEach((el: any) => {
    if ('disabled' in el) {
      el.disabled = disabled;
      return;
    }

    el.style.pointerEvents = disabled ? 'none' : '';
    el.setAttribute('aria-disabled', String(disabled));
  });
}

function pluginMetaDependencyPath(
  path: string[],
  pluginName: string,
  scope = 'default'
) {
  return [...path, '$pluginMeta', pluginName, scope];
}

function notifyPluginMetaDependency(
  stateKey: string,
  path: string[],
  pluginName: string,
  scope?: string
) {
  const rootMeta = getShadowMetadata(stateKey, []);
  const dependencyMeta = getShadowMetadata(
    stateKey,
    pluginMetaDependencyPath(path, pluginName, scope)
  );

  dependencyMeta?.pathComponents?.forEach((componentId) => {
    rootMeta?.components?.get(componentId)?.forceUpdate();
  });
}

function createProxyHandler<
  T,
  const TPlugins extends readonly CogsPlugin<
    any,
    any,
    any,
    any,
    any,
    any,
    any
  >[],
>(
  stateKey: string,
  effectiveSetState: EffectiveSetState<T>,
  outerComponentId: string,
  sessionId?: string
): StateObject<T, TPlugins> {
  const proxyCache = new Map<string, any>();
  const transformIds = new WeakMap<Function, number>();
  let nextTransformId = 0;
  // A mounted owner can visit indefinitely many item paths and derived views.
  const maxCachedProxies = 1000;

  function rebuildStateShape({
    path = [],
    meta,
    componentId,
  }: {
    path: string[];
    componentId: string;
    meta?: MetaData;
  }): any {
    const rawMeta = getShadowMetadata(stateKey, path);
    if (rawMeta?.isRaw) {
      return getShadowValue(stateKey, path);
    }

    const derivationSignature = meta
      ? JSON.stringify([
          meta.arrayViews,
          meta.transforms?.map(({ type, fn, path: transformPath }) => {
            let id = transformIds.get(fn);
            if (id === undefined) {
              id = nextTransformId++;
              transformIds.set(fn, id);
            }
            return [type, transformPath, id];
          }),
        ])
      : '';

    const cacheKey =
      path.join('.') + ':' + componentId + ':' + derivationSignature;
    if (proxyCache.has(cacheKey)) {
      const cached = proxyCache.get(cacheKey);
      proxyCache.delete(cacheKey);
      proxyCache.set(cacheKey, cached);
      return cached;
    }
    const stateKeyPathKey = [stateKey, ...path].join('.');

    const proxyTarget = () => {};

    function getPluginContext(
      pluginName: string,
      state: StateObject<any>,
      target: ChainMethodTarget = 'field'
    ): ChainMethodContext {
      const store = pluginStore.getState();
      return {
        stateKey,
        path,
        pluginName,
        state,
        options: store.pluginOptions.get(stateKey)?.get(pluginName),
        hookData: store.getHookResult(stateKey, pluginName),
        $get: () => getScopedData(stateKey, path, meta).value,
        $update: (payload) => {
          // Validate the result of a functional update as well as direct writes.
          effectiveSetState(
            (previous: T) => {
              const next = isFunction(payload) ? payload(previous) : payload;
              if (!matchesTarget(target, valueKind(next))) {
                throw new TypeError(
                  `Plugin ${pluginName} must update a ${target} target with a matching value`
                );
              }
              return next;
            },
            path,
            { updateType: 'update' }
          );
          return { synced: () => {} };
        },
        $applyOperation: (operation: UpdateTypeDetail, metaData) => {
          effectiveSetState(operation.newValue, operation.path, {
            updateType: operation.updateType,
            itemId: operation.itemId,
            metaData,
          });
        },
        getFieldMetaData: () =>
          getPluginMetaDataMap(stateKey, path)?.get(pluginName),
        setFieldMetaData: (data) =>
          setPluginMetaData(stateKey, path, pluginName, data),
        removeFieldMetaData: () =>
          removePluginMetaData(stateKey, path, pluginName),
        watchPluginMeta: (scope) =>
          registerComponentDependency(
            stateKey,
            componentId,
            pluginMetaDependencyPath(path, pluginName, scope)
          ),
        notifyPluginMeta: (scope) =>
          notifyPluginMetaDependency(stateKey, path, pluginName, scope),
        getFieldRefs: () => getFieldRefsForPath(stateKey, path),
        getFieldElements: () => getFieldElementsForPath(stateKey, path),
        setFieldDisabled: (disabled) =>
          setFieldDisabledForPath(stateKey, path, disabled),
      };
    }

    const handler = {
      apply(target: any, thisArg: any, args: any) {
        if (args.length === 0) {
          // FIX: Calculate viewIds from meta so filters/sorts are respected
          const arrayPathKey = path.length > 0 ? path.join('.') : 'root';
          const viewIds = meta?.arrayViews?.[arrayPathKey];

          // Pass viewIds to getShadowValue to get the filtered/sorted data
          registerComponentDependency(stateKey, componentId, path);
          return getShadowValue(stateKey, path, viewIds);
        }

        // Setter: state.count(5)
        const newValue = args[0];
        effectiveSetState(newValue, path, { updateType: 'update' });
        return true;
      },

      get(target: any, prop: string, receiver: any) {
        // === ADD SYMBOL HANDLERS FIRST (before string checks) ===

        // Handle Symbol.toPrimitive - critical for React DevTools
        if (prop === (Symbol.toPrimitive as any)) {
          return (hint: string) => {
            if (hint === 'number') return NaN;
            if (hint === 'string') {
              const pathStr = path.join('.');
              return `[CogsState: ${pathStr || 'root'}]`;
            }
            return null;
          };
        }

        // Handle Symbol.toStringTag - used by Object.prototype.toString
        if (prop === (Symbol.toStringTag as any)) {
          return 'CogsState';
        }

        // Handle Symbol.iterator for arrays
        if (prop === (Symbol.iterator as any)) {
          const { value } = getScopedData(stateKey, path, meta);
          if (Array.isArray(value)) {
            return function* () {
              for (let i = 0; i < value.length; i++) {
                yield value[i];
              }
            };
          }
          return undefined;
        }

        if (prop === 'call' || prop === 'apply' || prop === 'bind') {
          return Reflect.get(target, prop, receiver);
        }

        if (typeof prop !== 'string') {
          return Reflect.get(target, prop);
        }
        if (prop === '$getPluginContext')
          return (name: string) => getPluginContext(name, receiver);
        if (path.length === 0 && prop in rootLevelMethods) {
          return rootLevelMethods[prop as keyof typeof rootLevelMethods];
        }

        if (typeof prop === 'string' && !prop.startsWith('$')) {
          const { value } = getScopedData(stateKey, path, meta);
          const hasStateChild =
            value !== null &&
            typeof value === 'object' &&
            !Array.isArray(value) &&
            Object.prototype.hasOwnProperty.call(value, prop);

          if (hasStateChild) {
            const nextPath = [...path, prop];
            return rebuildStateShape({
              path: nextPath,
              componentId: componentId!,
              meta,
            });
          }

          const nextPath = [...path, prop];
          return rebuildStateShape({
            path: nextPath,
            componentId: componentId!,
            meta,
          });
        }
        if (prop === '$_rebuildStateShape') {
          return rebuildStateShape;
        }

        // Removed: $sync is now owned by Shape Plugin
        // Removed: $_status and $getStatus are now owned by Shape Plugin
        if (prop === '$removeStorage') {
          return () => {
            const initialState =
              getGlobalStore.getState().initialStateGlobal[stateKey];
            const initalOptionsGet = getInitialOptions(stateKey as string);
            const localKey = isFunction(initalOptionsGet?.localStorage?.key)
              ? initalOptionsGet.localStorage.key(initialState)
              : initalOptionsGet?.localStorage?.key;
            const storageKey =
              sessionId && localKey
                ? `${sessionId}-${stateKey}-${localKey}`
                : undefined;
            removeFromLocalStorage(storageKey);
          };
        }
        if (prop === '$setRaw') {
          return (value: any) => {
            const currentMeta = getShadowMetadata(stateKey, path) || {};
            setShadowMetadata(stateKey, path, { ...currentMeta, isRaw: true });
            effectiveSetState(value, path, { updateType: 'update' });
          };
        }

        if (prop === '$validate') {
          return (keys?: readonly string[]) => {
            const store = getGlobalStore.getState();

            if (keys) {
              const results = keys.map((key) => {
                const targetPath = [...path, key];
                const targetValue = store.getShadowValue(stateKey, targetPath);
                const currentMeta =
                  store.getShadowMetadata(stateKey, targetPath) || {};
                const fieldSchema = currentMeta.typeInfo?.schema;

                if (!fieldSchema) {
                  return {
                    key,
                    path: targetPath,
                    success: true,
                    data: targetValue,
                  };
                }

                const result = (fieldSchema as any).safeParse(targetValue);
                const zodErrors =
                  result.error?.issues || result.error?.errors || [];

                store.setShadowMetadata(stateKey, targetPath, {
                  ...currentMeta,
                  validation: {
                    status: result.success ? 'VALID' : 'INVALID',
                    errors: result.success
                      ? []
                      : [
                          {
                            source: 'client',
                            message: zodErrors[0]?.message || 'Invalid value',
                            severity: 'error',
                            code: zodErrors[0]?.code,
                          },
                        ],
                    lastValidated: Date.now(),
                    validatedValue: targetValue,
                  },
                });
                store.notifyPathSubscribers(
                  [stateKey, ...targetPath].join('.'),
                  {
                    type: 'VALIDATION_UPDATE',
                  }
                );

                return {
                  key,
                  path: targetPath,
                  success: result.success,
                  data: result.success ? result.data : undefined,
                  error: result.success ? undefined : result.error,
                };
              });

              notifyComponents(stateKey);

              return {
                success: results.every((result) => result.success),
                results,
              };
            }

            // 1. Get Data & Schema
            const { value } = getScopedData(stateKey, path, meta);
            const opts = store.getInitialOptions(stateKey);
            const schema =
              opts?.validation?.zodSchemaV4 || opts?.validation?.zodSchemaV3;

            // If no schema, assume valid
            if (!schema) {
              return { success: true, data: value };
            }

            // 2. Run Zod Validation
            const result = (schema as any).safeParse(value);

            // 3. Update State Logic
            if (result.success) {
              const currentMeta = store.getShadowMetadata(stateKey, path) || {};
              store.setShadowMetadata(stateKey, path, {
                ...currentMeta,
                validation: {
                  status: 'VALID',
                  errors: [],
                  lastValidated: Date.now(),
                },
              });
            } else {
              // Zod v4 uses 'issues', Zod v3 uses 'errors'
              const zodErrors =
                result.error?.issues || result.error?.errors || [];

              zodErrors.forEach((error: any) => {
                const errorPath = [...path, ...error.path.map(String)];
                const currentMeta =
                  store.getShadowMetadata(stateKey, errorPath) || {};

                store.setShadowMetadata(stateKey, errorPath, {
                  ...currentMeta,
                  validation: {
                    status: 'INVALID',
                    errors: [
                      {
                        source: 'client',
                        message: error.message,
                        severity: 'error',
                        code: error.code,
                      },
                    ],
                    lastValidated: Date.now(),
                    validatedValue: store.getShadowValue(stateKey, errorPath),
                  },
                });
              });
            }

            notifyComponents(stateKey);

            return result;
          };
        }
        if (prop === '$showValidationErrors') {
          return () => {
            const { shadowMeta } = getScopedData(stateKey, path, meta);
            if (
              shadowMeta?.validation?.status === 'INVALID' &&
              shadowMeta.validation.errors.length > 0
            ) {
              // Return only error-severity messages (not warnings)
              return shadowMeta.validation.errors
                .filter((err) => err.severity === 'error')
                .map((err) => err.message);
            }
            return [];
          };
        }
        if (prop === '$validationErrors') {
          return (keys?: readonly string[]) => {
            const store = getGlobalStore.getState();
            const summarizePath = (targetPath: string[]) => {
              const validationState = store.getShadowMetadata(
                stateKey,
                targetPath
              )?.validation;
              const allErrors = (validationState?.errors || []).map((err) => ({
                ...err,
                path: targetPath,
              }));
              const errors = allErrors.filter(
                (err) => err.severity === 'error'
              );
              const warnings = allErrors.filter(
                (err) => err.severity === 'warning'
              );
              const severity: ValidationSeverity =
                errors.length > 0
                  ? 'error'
                  : warnings.length > 0
                    ? 'warning'
                    : undefined;

              return {
                status: validationState?.status || 'NOT_VALIDATED',
                severity,
                hasErrors: errors.length > 0,
                hasWarnings: warnings.length > 0,
                message: errors[0]?.message || warnings[0]?.message || '',
                errors: errors.map((err) => err.message),
                warnings: warnings.map((err) => err.message),
                allErrors,
                path: targetPath,
                getData: () => store.getShadowValue(stateKey, targetPath),
              } satisfies ValidationFieldSummary;
            };

            const childKeys =
              keys ??
              Object.keys(store.getShadowNode(stateKey, path) ?? {}).filter(
                (key) => key !== '_meta'
              );

            return childKeys.map((key) => summarizePath([...path, key]));
          };
        }

        if (prop === '$getSelected') {
          return () => {
            const arrayKey = [stateKey, ...path].join('.');
            registerComponentDependency(stateKey, componentId, [
              ...path,
              'getSelected',
            ]);

            const selectedItemKey = getGlobalStore
              .getState()
              .selectedIndicesMap.get(arrayKey);
            if (!selectedItemKey) {
              return undefined;
            }

            const viewKey = path.join('.');
            const currentViewIds = meta?.arrayViews?.[viewKey];
            const selectedItemId = selectedItemKey.split('.').pop();

            // FIX: Only return the selected item if it exists in the current filtered/sorted view.
            if (currentViewIds && !currentViewIds.includes(selectedItemId!)) {
              return undefined;
            }

            const value = getShadowValue(
              stateKey,
              selectedItemKey.split('.').slice(1)
            );
            if (value === undefined) {
              return undefined;
            }

            return rebuildStateShape({
              path: selectedItemKey.split('.').slice(1) as string[],
              componentId: componentId!,
              meta,
            });
          };
        }
        if (prop === '$getSelectedIndex') {
          return () => {
            // Key for the array in the global selection map (e.g., "myState.products")
            const arrayKey = stateKey + '.' + path.join('.');

            // Get the full path of the selected item (e.g., "myState.products.id:abc")
            const selectedItemKey = getGlobalStore
              .getState()
              .selectedIndicesMap.get(arrayKey);

            if (!selectedItemKey) {
              return -1; // Nothing is selected for this array.
            }

            // Get the list of item IDs for the current filtered/sorted view.
            const { keys: viewIds } = getArrayData(stateKey, path, meta);

            if (!viewIds) {
              return -1; // Should not happen if it's an array, but a safe guard.
            }

            // FIX: Extract just the ID from the full selected item path.
            const selectedId = selectedItemKey.split('.').pop();

            // Return the index of that ID within the current view's list of IDs.
            return (viewIds as string[]).indexOf(selectedId as string);
          };
        }
        if (prop === '$clearSelected') {
          notifySelectionComponents(stateKey, path);
          return () => {
            clearSelectedIndex({
              arrayKey: stateKey + '.' + path.join('.'),
            });
          };
        }

        if (prop === '$map') {
          return (
            callbackfn: (setter: any, index: number, arraySetter: any) => void
          ) => {
            // FIX: Use getArrayData to reliably get both the value and the keys of the current view.
            const { value: shadowValue, keys: arrayKeys } = getArrayData(
              stateKey,
              path,
              meta
            );
            registerComponentDependency(stateKey, componentId, path);
            if (!arrayKeys || !Array.isArray(shadowValue)) {
              return []; // It's valid to map over an empty array.
            }

            const arraySetter = rebuildStateShape({
              path,
              componentId: componentId!,
              meta,
            });

            return shadowValue.map((_item, index) => {
              const itemKey = arrayKeys[index];
              if (!itemKey) return undefined;

              // FIX: Construct the correct path to the item in the original store.
              // The path is the array's path plus the specific item's unique key.
              const itemPath = [...path, itemKey];

              const itemSetter = rebuildStateShape({
                path: itemPath, // This now correctly points to the item in the shadow store.
                componentId: componentId!,
                meta,
              });

              return callbackfn(itemSetter, index, arraySetter);
            });
          };
        }

        if (prop === '$filter') {
          return (callbackfn: (value: any, index: number) => boolean) => {
            const arrayPathKey = path.length > 0 ? path.join('.') : 'root';

            // ✅ FIX: Get keys from `getArrayData` which correctly resolves them from meta or the full list.
            const { keys: currentViewIds, value: array } = getArrayData(
              stateKey,
              path,
              meta
            );

            if (!Array.isArray(array)) {
              throw new Error('filter can only be used on arrays');
            }

            // Filter the array and collect the IDs of the items that pass
            const filteredIds: string[] = [];
            array.forEach((item, index) => {
              if (callbackfn(item, index)) {
                // currentViewIds[index] is the original ID before filtering
                const id = currentViewIds[index];
                if (id) {
                  filteredIds.push(id);
                }
              }
            });

            // The rest is the same...
            return rebuildStateShape({
              path,
              componentId: componentId!,
              meta: {
                ...meta,
                arrayViews: {
                  ...meta?.arrayViews,
                  [arrayPathKey]: filteredIds,
                },
                transforms: [
                  ...(meta?.transforms || []),
                  { type: 'filter', fn: callbackfn, path },
                ],
              },
            });
          };
        }
        if (prop === '$sort') {
          return (compareFn: (a: any, b: any) => number) => {
            const arrayPathKey = path.length > 0 ? path.join('.') : 'root';

            // FIX: Use the more robust `getArrayData` which always correctly resolves the keys for a view.
            const { value: currentArray, keys: currentViewIds } = getArrayData(
              stateKey,
              path,
              meta
            );

            if (!Array.isArray(currentArray) || !currentViewIds) {
              throw new Error('No array keys found for sorting');
            }

            // ... (rest of the function is the same and now works)
            const itemsWithIds = currentArray.map((item, index) => ({
              item,
              key: currentViewIds[index],
            }));
            itemsWithIds.sort((a, b) => compareFn(a.item, b.item));
            const sortedIds = itemsWithIds.map((i) => i.key as string);

            return rebuildStateShape({
              path,
              componentId: componentId!,
              meta: {
                ...meta,
                arrayViews: {
                  ...meta?.arrayViews,
                  [arrayPathKey]: sortedIds,
                },
                transforms: [
                  ...(meta?.transforms || []),
                  { type: 'sort', fn: compareFn, path },
                ],
              },
            });
          };
        }

        if (prop === '$list') {
          return (
            callbackfn: (
              setter: any,
              index: number,
              arraySetter: any
            ) => ReactNode
          ) => {
            const ListWrapper = () => {
              const componentIdsRef = useRef<Map<string, string>>(new Map());

              const [, forceUpdate] = useState({});

              const arrayPathKey = path.length > 0 ? path.join('.') : 'root';

              const validIds = applyTransforms(stateKey, path, meta);

              useEffect(() => {
                const activeIds = new Set(validIds);
                for (const itemKey of componentIdsRef.current.keys()) {
                  if (!activeIds.has(itemKey)) {
                    componentIdsRef.current.delete(itemKey);
                  }
                }
              });

              // Memoize the updated meta to prevent creating new objects on every render
              const updatedMeta = useMemo(() => {
                return {
                  ...meta,
                  arrayViews: {
                    ...meta?.arrayViews,
                    [arrayPathKey]: validIds,
                  },
                };
              }, [meta, arrayPathKey, validIds]);

              // Now use the updated meta when getting array data
              const { value: arrayValues } = getArrayData(
                stateKey,
                path,
                updatedMeta
              );

              useEffect(() => {
                const unsubscribe = getGlobalStore
                  .getState()
                  .subscribeToPath(stateKeyPathKey, (e) => {
                    if (e.type === 'GET_SELECTED') {
                      return;
                    }
                    const shadowMeta = getGlobalStore
                      .getState()
                      .getShadowMetadata(stateKey, path);

                    const caches = shadowMeta?.transformCaches;
                    if (caches) {
                      // Iterate over ALL keys in the cache map.
                      for (const key of caches.keys()) {
                        // If the key belongs to this component instance, delete it.
                        // This purges caches for 'sort by name', 'sort by score', etc.
                        if (key.startsWith(componentId)) {
                          caches.delete(key);
                        }
                      }
                    }

                    if (
                      e.type === 'INSERT' ||
                      e.type === 'INSERT_MANY' ||
                      e.type === 'REMOVE' ||
                      e.type === 'CLEAR_SELECTION'
                    ) {
                      forceUpdate({});
                    }
                  });

                return () => {
                  unsubscribe();
                };

                // This effect's logic now depends on the componentId to perform the purge.
              }, [componentId, stateKeyPathKey]);

              if (!Array.isArray(arrayValues)) {
                return null;
              }

              // Continue using updatedMeta for the rest of your logic instead of meta
              const arraySetter = rebuildStateShape({
                path,
                componentId: componentId!,
                meta: updatedMeta, // Use updated meta here
              });

              const returnValue = arrayValues.map((item, localIndex) => {
                const itemKey = validIds[localIndex];

                if (!itemKey) {
                  return null;
                }

                let itemComponentId = componentIdsRef.current.get(itemKey);
                if (!itemComponentId) {
                  itemComponentId = uuidv4();
                  componentIdsRef.current.set(itemKey, itemComponentId);
                }

                const itemPath = [...path, itemKey];

                return createElement(MemoizedCogsItemWrapper, {
                  key: itemKey,
                  stateKey,
                  itemComponentId,
                  itemPath,
                  localIndex,
                  arraySetter,
                  rebuildStateShape,
                  renderFn: callbackfn,
                });
              });

              return <>{returnValue}</>;
            };

            return <ListWrapper />;
          };
        }
        if (prop === '$stateFlattenOn') {
          return (fieldName: string) => {
            // FIX: Get the definitive list of IDs for the current view from meta.arrayViews.
            const arrayPathKey = path.length > 0 ? path.join('.') : 'root';
            const viewIds = meta?.arrayViews?.[arrayPathKey];

            const currentState = getGlobalStore
              .getState()
              .getShadowValue(stateKey, path, viewIds);

            if (!Array.isArray(currentState)) return [];

            return rebuildStateShape({
              path: [...path, '[*]', fieldName],
              componentId: componentId!,
              meta,
            });
          };
        }
        if (prop === '$index') {
          return (index: number) => {
            const arrayPathKey = path.length > 0 ? path.join('.') : 'root';
            const viewIds = meta?.arrayViews?.[arrayPathKey];

            if (viewIds) {
              const itemId = viewIds[index];
              if (!itemId) return undefined;
              return rebuildStateShape({
                path: [...path, itemId],
                componentId: componentId!,
                meta,
              });
            }

            // ✅ FIX: Get the metadata and use the `arrayKeys` property.
            const shadowMeta = getShadowMetadata(stateKey, path);
            if (!shadowMeta?.arrayKeys) return undefined;

            const itemId = shadowMeta.arrayKeys[index];
            if (!itemId) return undefined;

            return rebuildStateShape({
              path: [...path, itemId],
              componentId: componentId!,
              meta,
            });
          };
        }
        if (prop === '$last') {
          return () => {
            const { keys: currentViewIds } = getArrayData(stateKey, path, meta);
            if (!currentViewIds || currentViewIds.length === 0) {
              return undefined;
            }
            const lastItemKey = currentViewIds[currentViewIds.length - 1];

            if (!lastItemKey) {
              return undefined;
            }
            const newPath = [...path, lastItemKey];

            return rebuildStateShape({
              path: newPath,
              componentId: componentId!,
              meta,
            });
          };
        }
        if (prop === '$insert') {
          return (
            payload: InsertParams<InferArrayElement<T>>,
            index?: number
          ) => {
            effectiveSetState(payload as any, path, {
              updateType: 'insert',
              index,
            });
          };
        }
        if (prop === '$insertMany') {
          return (payload: InferArrayElement<T>[]) => {
            // Call the one true path for all state changes.
            effectiveSetState(payload as any, path, {
              updateType: 'insert_many',
            });
          };
        }
        if (prop === '$uniqueInsert') {
          return (
            payload: UpdateArg<T>,
            fields?: (keyof InferArrayElement<T>)[],
            onMatch?: (existingItem: any) => any
          ) => {
            const { value: currentArray } = getScopedData(
              stateKey,
              path,
              meta
            ) as {
              value: any[];
            };
            const newValue = isFunction<T>(payload)
              ? payload(currentArray as any)
              : (payload as any);

            let matchedItem: any = null;
            const isUnique = !currentArray.some((item) => {
              const isMatch = fields
                ? fields.every((field) =>
                    isDeepEqual(item[field], newValue[field])
                  )
                : isDeepEqual(item, newValue);
              if (isMatch) matchedItem = item;
              return isMatch;
            });

            if (isUnique) {
              effectiveSetState(newValue, path, { updateType: 'insert' });
            } else if (onMatch && matchedItem) {
              const updatedItem = onMatch(matchedItem);
              const updatedArray = currentArray.map((item) =>
                isDeepEqual(item, matchedItem) ? updatedItem : item
              );

              effectiveSetState(updatedArray as any, path, {
                updateType: 'update',
              });
            }
          };
        }
        if (prop === '$cut') {
          return (index?: number, _options?: { waitForSync?: boolean }) => {
            const shadowMeta = getShadowMetadata(stateKey, path);

            if (!shadowMeta?.arrayKeys || shadowMeta.arrayKeys.length === 0)
              return;

            const indexToCut =
              index === -1
                ? shadowMeta.arrayKeys.length - 1
                : index !== undefined
                  ? index
                  : shadowMeta.arrayKeys.length - 1;

            const idToCut = shadowMeta.arrayKeys[indexToCut];
            if (!idToCut) return;
            effectiveSetState(null, [...path, idToCut], {
              updateType: 'cut',
            });
          };
        }
        if (prop === '$cutSelected') {
          return () => {
            const arrayKey = [stateKey, ...path].join('.');

            const { keys: currentViewIds } = getArrayData(stateKey, path, meta);
            if (!currentViewIds || currentViewIds.length === 0) {
              return;
            }
            const selectedItemKey = getGlobalStore
              .getState()
              .selectedIndicesMap.get(arrayKey);

            if (!selectedItemKey) {
              return;
            }
            const selectedId = selectedItemKey.split('.').pop() as string;

            if (!(currentViewIds as any[]).includes(selectedId!)) {
              return;
            }
            const pathForCut = selectedItemKey.split('.').slice(1);
            getGlobalStore.getState().clearSelectedIndex({ arrayKey });

            const parentPath = pathForCut.slice(0, -1);
            notifySelectionComponents(stateKey, parentPath);

            effectiveSetState(null, pathForCut, {
              updateType: 'cut',
            });
          };
        }
        if (prop === '$cutByValue') {
          return (value: string | number | boolean) => {
            const {
              isArray,
              value: array,
              keys,
            } = getArrayData(stateKey, path, meta);

            if (!isArray) return;

            const found = findArrayItem(array, keys, (item) => item === value);
            if (found) {
              effectiveSetState(null, [...path, found.key], {
                updateType: 'cut',
              });
            }
          };
        }

        if (prop === '$toggleByValue') {
          return (value: string | number | boolean) => {
            const {
              isArray,
              value: array,
              keys,
            } = getArrayData(stateKey, path, meta);

            if (!isArray) return;

            const found = findArrayItem(array, keys, (item) => item === value);

            if (found) {
              const pathForItem = [...path, found.key];

              effectiveSetState(null, pathForItem, {
                updateType: 'cut',
              });
            } else {
              effectiveSetState(value as any, path, { updateType: 'insert' });
            }
          };
        }
        if (prop === '$findWith') {
          return (searchKey: string, searchValue: any) => {
            const { isArray, value, keys } = getArrayData(stateKey, path, meta);

            if (!isArray) {
              throw new Error('findWith can only be used on arrays');
            }

            const found = findArrayItem(
              value,
              keys,
              (item) => item?.[searchKey] === searchValue
            );

            if (found) {
              return rebuildStateShape({
                path: [...path, found.key],
                componentId: componentId!,
                meta,
              });
            }

            return null;
          };
        }
        if (prop === '$cutThis') {
          const { value: shadowValue } = getScopedData(stateKey, path, meta);
          const parentPath = path.slice(0, -1);
          notifySelectionComponents(stateKey, parentPath);
          return () => {
            effectiveSetState(shadowValue, path, { updateType: 'cut' });
          };
        }

        if (prop === '$get') {
          return () => {
            registerComponentDependency(stateKey, componentId, path);
            const { value } = getScopedData(stateKey, path, meta);
            return value;
          };
        }

        if (prop === '$derive') {
          return (selector: (state: any) => any) => {
            if (typeof selector !== 'function') {
              throw new Error(
                'CogsState: $derive requires a selector function.'
              );
            }

            return selector(
              rebuildStateShape({
                path,
                componentId,
                meta,
              })
            );
          };
        }

        if (prop === '$$derive') {
          return (
            arg1: readonly SignalDependency<any>[] | ((state: any) => any),
            arg2?: (values: any[]) => any
          ) => {
            if (Array.isArray(arg1)) {
              if (typeof arg2 !== 'function') {
                throw new Error(
                  'CogsState: $$derive(dependencies, selector) requires a selector function.'
                );
              }

              return $cogsSignal({
                _stateKey: stateKey,
                _path: path,
                _effect: arg2.toString(),
                _dependencies: arg1.map((dependency) => ({
                  stateKey: dependency.$_stateKey,
                  path: dependency.$_path,
                })),
                _meta: meta,
              });
            }

            if (typeof arg1 !== 'function') {
              throw new Error(
                'CogsState: $$derive requires a selector function.'
              );
            }

            return $cogsSignal({
              _stateKey: stateKey,
              _path: path,
              _effect: arg1.toString(),
              _meta: meta,
            });
          };
        }

        if (prop === '$$get') {
          return () =>
            $cogsSignal({ _stateKey: stateKey, _path: path, _meta: meta });
        }

        if (prop == 'getLocalStorage') {
          return (key: string) =>
            loadFromLocalStorage(sessionId + '-' + stateKey + '-' + key);
        }
        if (prop === '$isSelected') {
          const parentPathArray = path.slice(0, -1);
          const parentMeta = getShadowMetadata(stateKey, parentPathArray);

          if (parentMeta?.arrayKeys) {
            const fullParentKey = stateKey + '.' + parentPathArray.join('.');
            const selectedItemKey = getGlobalStore
              .getState()
              .selectedIndicesMap.get(fullParentKey);

            const fullItemKey = stateKey + '.' + path.join('.');

            return selectedItemKey === fullItemKey;
          }
          return undefined;
        }

        if (prop === '$setSelected') {
          return (value: boolean) => {
            const parentPath = path.slice(0, -1);
            const fullParentKey = stateKey + '.' + parentPath.join('.');
            const fullItemKey = stateKey + '.' + path.join('.');

            notifySelectionComponents(stateKey, parentPath, undefined);

            if (value) {
              getGlobalStore
                .getState()
                .setSelectedIndex(fullParentKey, fullItemKey);
            }
          };
        }

        if (prop === '$toggleSelected') {
          return () => {
            const parentPath = path.slice(0, -1);
            const fullParentKey = stateKey + '.' + parentPath.join('.');
            const fullItemKey = stateKey + '.' + path.join('.');

            const currentSelected = getGlobalStore
              .getState()
              .selectedIndicesMap.get(fullParentKey);

            if (currentSelected === fullItemKey) {
              getGlobalStore
                .getState()
                .clearSelectedIndex({ arrayKey: fullParentKey });
            } else {
              getGlobalStore
                .getState()
                .setSelectedIndex(fullParentKey, fullItemKey);
            }
            notifySelectionComponents(stateKey, parentPath);
          };
        }

        if (prop === '$clearValidation') {
          return (subPath?: string[]) => {
            const targetPath = subPath ? [...path, ...subPath] : path;
            const store = getGlobalStore.getState();

            // 1. Get the node where we want to start clearing
            const startNode = store.getShadowNode(stateKey, targetPath);

            if (!startNode) return;

            // 2. Define a stack for iterative traversal (avoids recursion depth issues)
            // Stack items: [currentNode, currentPathArray]
            const stack: [any, string[]][] = [[startNode, targetPath]];

            while (stack.length > 0) {
              const [node, currPath] = stack.pop()!;

              if (!node || typeof node !== 'object') continue;

              // 3. Clear validation on the current node if it exists
              if (node._meta?.validation) {
                // Reset the validation object
                node._meta.validation = {
                  status: 'NOT_VALIDATED',
                  errors: [],
                  lastValidated: Date.now(),
                  validatedValue: undefined,
                };

                // 4. Notify specific path subscribers so isolated fields update
                const fullPathKey = [stateKey, ...currPath].join('.');
                store.notifyPathSubscribers(fullPathKey, {
                  type: 'VALIDATION_CLEAR',
                });
              }

              // 5. Add children to stack to continue traversal
              const keys = Object.keys(node);
              for (const key of keys) {
                if (key !== '_meta') {
                  stack.push([node[key], [...currPath, key]]);
                }
              }
            }

            // 6. Notify root components
            notifyComponents(stateKey);
          };
        }
        if (path.length == 0) {
          if (prop === '$_componentId') {
            return componentId;
          }
          if (prop === '$setOptions') {
            return (options: OptionsType<T>) => {
              setOptions({ stateKey, options, initialOptionsPart: {} });
            };
          }

          if (prop === '$_applyUpdate') {
            return (
              value: any,
              path: string[],
              updateType: 'update' | 'insert' | 'cut' = 'update'
            ) => {
              effectiveSetState(value, path, { updateType });
            };
          }

          if (prop === '$_getEffectiveSetState') {
            return effectiveSetState;
          }
          if (prop === '$getPluginMetaData') {
            return (pluginName: string) =>
              getPluginMetaDataMap(stateKey, path)?.get(pluginName);
          }
          if (prop === '$addPluginMetaData') {
            return (pluginName: string, data: Record<string, any>) =>
              setPluginMetaData(stateKey, path, pluginName, data);
          }
          if (prop === '$removePluginMetaData') {
            return (pluginName: string) =>
              removePluginMetaData(stateKey, path, pluginName);
          }
          if (prop === '$addZodValidation') {
            return (
              zodErrors: any[],
              source: 'client' | 'sync_engine' | 'api'
            ) => {
              const store = getGlobalStore.getState();
              zodErrors.forEach((error) => {
                const errorPath = error.path.map(String);
                const currentMeta =
                  store.getShadowMetadata(stateKey, errorPath) || {};

                store.setShadowMetadata(stateKey, errorPath, {
                  ...currentMeta,
                  validation: {
                    status: 'INVALID',
                    errors: [
                      {
                        source: source || 'client',
                        message: error.message,
                        severity: 'error',
                        code: error.code,
                      },
                    ],
                    lastValidated: Date.now(),
                    validatedValue: undefined,
                  },
                });
                store.notifyPathSubscribers(
                  [stateKey, ...errorPath].join('.'),
                  {
                    type: 'VALIDATION_UPDATE',
                  }
                );
              });
              notifyComponents(stateKey);
            };
          }

          if (prop === '$clearZodValidationPaths') {
            return (paths: string[][]) => {
              const store = getGlobalStore.getState();
              paths.forEach((targetPath) => {
                const currentMeta =
                  store.getShadowMetadata(stateKey, targetPath) || {};
                if (!currentMeta.validation) return;

                store.setShadowMetadata(stateKey, targetPath, {
                  ...currentMeta,
                  validation: {
                    status: 'NOT_VALIDATED',
                    errors: [],
                    lastValidated: Date.now(),
                    validatedValue: undefined,
                  },
                });
                store.notifyPathSubscribers(
                  [stateKey, ...targetPath].join('.'),
                  {
                    type: 'VALIDATION_CLEAR',
                  }
                );
              });
              notifyComponents(stateKey);
            };
          }

          if (prop === '$applyOperation') {
            return (
              operation: UpdateTypeDetail & {
                validation?: any[];
                version?: string;
              },
              metaData?: Record<string, any>
            ) => {
              let index: number | undefined;
              if (
                operation.insertAfterId &&
                operation.updateType === 'insert'
              ) {
                const shadowMeta = getShadowMetadata(stateKey, operation.path);
                if (shadowMeta?.arrayKeys) {
                  const afterIndex = shadowMeta.arrayKeys.indexOf(
                    operation.insertAfterId
                  );
                  if (afterIndex !== -1) {
                    index = afterIndex + 1; // Insert after the found item
                  }
                }
              }

              effectiveSetState(operation.newValue, operation.path, {
                updateType: operation.updateType,
                itemId: operation.itemId,
                index, // Pass the calculated index
                metaData,
              });
            };
          }
          if (prop === '$applyJsonPatch') {
            return (patches: Operation[]) => {
              const store = getGlobalStore.getState();
              const rootMeta = store.getShadowMetadata(stateKey, []);
              if (!rootMeta?.components) return;

              const convertPath = (jsonPath: string): string[] => {
                if (!jsonPath || jsonPath === '/') return [];
                return jsonPath
                  .split('/')
                  .slice(1)
                  .map((p) => p.replace(/~1/g, '/').replace(/~0/g, '~'));
              };

              const notifiedComponents = new Set<string>();

              for (const patch of patches) {
                const relativePath = convertPath(patch.path);

                switch (patch.op) {
                  case 'add':
                  case 'replace': {
                    const { value } = patch as {
                      op: 'add' | 'replace';
                      path: string;
                      value: any;
                    };
                    store.updateShadowAtPath(stateKey, relativePath, value);

                    // Bubble up - notify components at this path and all parent paths
                    let currentPath = [...relativePath];
                    while (true) {
                      const pathMeta = store.getShadowMetadata(
                        stateKey,
                        currentPath
                      );

                      if (pathMeta?.pathComponents) {
                        pathMeta.pathComponents.forEach((componentId) => {
                          if (!notifiedComponents.has(componentId)) {
                            const component =
                              rootMeta.components?.get(componentId);
                            if (component) {
                              component.forceUpdate();
                              notifiedComponents.add(componentId);
                            }
                          }
                        });
                      }

                      if (currentPath.length === 0) break;
                      currentPath.pop(); // Go up one level
                    }
                    break;
                  }
                  case 'remove': {
                    const parentPath = relativePath.slice(0, -1);
                    store.removeShadowArrayElement(stateKey, relativePath);

                    // Bubble up from parent path
                    let currentPath = [...parentPath];
                    while (true) {
                      const pathMeta = store.getShadowMetadata(
                        stateKey,
                        currentPath
                      );
                      if (pathMeta?.pathComponents) {
                        pathMeta.pathComponents.forEach((componentId) => {
                          if (!notifiedComponents.has(componentId)) {
                            const component =
                              rootMeta.components?.get(componentId);
                            if (component) {
                              component.forceUpdate();
                              notifiedComponents.add(componentId);
                            }
                          }
                        });
                      }

                      if (currentPath.length === 0) break;
                      currentPath.pop();
                    }
                    break;
                  }
                }
              }
            };
          }

          if (prop === '$getComponents')
            return () => getShadowMetadata(stateKey, [])?.components;
        }

        if (prop === '$validationWrapper') {
          return ({
            children,
            hideMessage,
          }: {
            children: ReactNode;
            hideMessage?: boolean;
          }) => (
            <ValidationWrapper
              formOpts={
                hideMessage ? { validation: { message: '' } } : undefined
              }
              path={path}
              stateKey={stateKey}
            >
              {children}
            </ValidationWrapper>
          );
        }

        if (prop === '$_stateKey') return stateKey;
        if (prop === '$_path') return path;
        if (prop === '$update') {
          return (payload: UpdateArg<T>) => {
            effectiveSetState(payload as any, path, { updateType: 'update' });

            return {
              synced: () => {
                // Removed: sync status tracking is now owned by Shape Plugin
              },
            };
          };
        }
        if (prop === '$toggle') {
          const { value: currentValueAtPath } = getScopedData(
            stateKey,
            path,
            meta
          );

          if (typeof currentValueAtPath != 'boolean') {
            throw new Error('toggle() can only be used on boolean values');
          }
          return () => {
            effectiveSetState(!currentValueAtPath as any, path, {
              updateType: 'update',
            });
          };
        }
        if (prop === '$isolate') {
          // We accept (renderFn) OR (deps, renderFn)
          return (
            arg1:
              | readonly SignalDependency<any>[]
              | ((state: any) => ReactNode),
            arg2?: (state: any) => ReactNode
          ) => {
            // Check if the first argument is the dependency array
            const hasDependencies = Array.isArray(arg1);

            // Normalize arguments
            const dependencies = hasDependencies ? arg1 : undefined;
            const renderFn = hasDependencies ? arg2 : arg1;

            if (!renderFn || typeof renderFn !== 'function') {
              throw new Error(
                'CogsState: $isolate requires a render function.'
              );
            }

            return (
              <IsolatedComponentWrapper
                stateKey={stateKey}
                path={path} // The path of the node calling $isolate (e.g. "form")
                dependencies={dependencies} // Pass the specific parts to watch
                rebuildStateShape={rebuildStateShape}
                renderFn={renderFn}
              />
            );
          };
        }
        if (prop === '$formElement') {
          return (child: FormControl<T>, formOpts?: FormOptsType) => {
            return (
              <FormElementWrapper
                stateKey={stateKey}
                path={path}
                rebuildStateShape={rebuildStateShape}
                setState={effectiveSetState}
                formOpts={formOpts}
                renderFn={child as any}
              />
            );
          };
        }
        // Built-in methods take precedence. Only resolve plugin methods on a miss.
        if (prop.startsWith('$')) {
          const methodName = prop.slice(1);
          const { value } = getScopedData(stateKey, path, meta);
          for (const plugin of pluginStore
            .getState()
            .getRegisteredPluginsForState(stateKey)) {
            if (!plugin.chainMethods) continue;
            const method = resolveMethod(
              plugin.chainMethods,
              methodName,
              path,
              value
            );
            if (method)
              return (...args: any[]) =>
                method.handler(
                  getPluginContext(plugin.name, receiver, method.target),
                  ...args
                );
          }
          return undefined;
        }
        const nextPath = [...path, prop];
        return rebuildStateShape({
          path: nextPath,
          componentId: componentId!,
          meta,
        });
      },
    };

    const proxyInstance = new Proxy(proxyTarget, handler);
    if (proxyCache.size >= maxCachedProxies) {
      proxyCache.delete(proxyCache.keys().next().value!);
    }
    proxyCache.set(cacheKey, proxyInstance);

    return proxyInstance;
  }

  // ... (rest of the function: rootLevelMethods, returnShape, etc.)
  const rootLevelMethods = {
    $revertToInitialState: (_obj?: { validationKey?: string }) => {
      const revertState =
        getGlobalStore.getState().initialStateGlobal[stateKey];

      clearSelectedIndexesForState(stateKey);
      initializeShadowState(stateKey, revertState);

      rebuildStateShape({
        path: [],
        componentId: outerComponentId!,
      });

      // Handle localStorage side-effects
      const initalOptionsGet = getInitialOptions(stateKey as string);
      const localKey = isFunction(initalOptionsGet?.localStorage?.key)
        ? initalOptionsGet?.localStorage?.key(revertState)
        : initalOptionsGet?.localStorage?.key;
      const storageKey =
        sessionId && localKey
          ? `${sessionId}-${stateKey}-${localKey}`
          : undefined;
      removeFromLocalStorage(storageKey);

      notifyComponents(stateKey);

      return revertState;
    },
    $initializeAndMergeShadowState: (newState: T) => {
      initializeAndMergeShadowState(stateKey, newState);
      notifyComponents(stateKey);
    },
    $updateInitialState: (newState: T) => {
      const newUpdaterState = createProxyHandler(
        stateKey,
        effectiveSetState,
        outerComponentId,
        sessionId
      );
      const initialState =
        getGlobalStore.getState().initialStateGlobal[stateKey];
      const initalOptionsGet = getInitialOptions(stateKey as string);
      const localKey = isFunction(initalOptionsGet?.localStorage?.key)
        ? initalOptionsGet?.localStorage?.key(initialState)
        : initalOptionsGet?.localStorage?.key;

      const storageKey =
        sessionId && localKey
          ? `${sessionId}-${stateKey}-${localKey}`
          : undefined;
      removeFromLocalStorage(storageKey);
      startTransition(() => {
        updateInitialStateGlobal(stateKey, newState);
        initializeShadowState(stateKey, newState);
        // initializeShadowStateNEW(stateKey, newState);

        const stateEntry = getGlobalStore
          .getState()
          .getShadowMetadata(stateKey, []);

        if (stateEntry) {
          stateEntry?.components?.forEach((component) => {
            if (component.reactiveType !== 'none') {
              component.forceUpdate();
            }
          });
        }
      });

      return {
        fetchId: (field: keyof T) => (newUpdaterState.$get() as any)[field],
      };
    },
  };

  const returnShape = rebuildStateShape({
    componentId: outerComponentId,
    path: [],
  });

  return returnShape;
}

type SignalPathDependency = {
  stateKey: string;
  path: string[];
};

type CogsSignalDescriptor = {
  _path: string[];
  _stateKey: string;
  _effect?: string;
  _dependencies?: SignalPathDependency[];
  _meta?: MetaData;
};

export function $cogsSignal(proxy: CogsSignalDescriptor) {
  return createElement(SignalRenderer, { proxy });
}

function SignalRenderer({ proxy }: { proxy: CogsSignalDescriptor }) {
  const elementRef = useRef<HTMLSpanElement>(null);
  const instanceIdRef = useRef<string | null>(null);
  const isSetupRef = useRef(false);
  const dependencies = proxy._dependencies?.length
    ? proxy._dependencies
    : [{ stateKey: proxy._stateKey, path: proxy._path }];
  const uniqueDependencies = dependencies.filter(
    (dependency, index, all) =>
      all.findIndex(
        (candidate) =>
          candidate.stateKey === dependency.stateKey &&
          candidate.path.join('\x00') === dependency.path.join('\x00')
      ) === index
  );
  const signalId = uniqueDependencies
    .map(({ stateKey, path }) => `${stateKey}-${path.join('.')}`)
    .join('--');

  const arrayPathKey = proxy._path.length > 0 ? proxy._path.join('.') : 'root';
  const viewIds = proxy._meta?.arrayViews?.[arrayPathKey];

  const value = proxy._dependencies?.length
    ? uniqueDependencies.map(({ stateKey, path }) =>
        getShadowValue(stateKey, path)
      )
    : getShadowValue(proxy._stateKey, proxy._path, viewIds);

  useEffect(() => {
    const element = elementRef.current;
    if (!element || isSetupRef.current) return;

    const timeoutId = setTimeout(() => {
      if (!element.parentElement) {
        console.warn('Parent element not found for signal', signalId);
        return;
      }

      const parentElement = element.parentElement;
      const childNodes = Array.from(parentElement.childNodes);
      const position = childNodes.indexOf(element);

      let parentId = parentElement.getAttribute('data-parent-id');
      if (!parentId) {
        parentId = `parent-${crypto.randomUUID()}`;
        parentElement.setAttribute('data-parent-id', parentId);
      }

      instanceIdRef.current = `instance-${crypto.randomUUID()}`;

      const signalRegistration = {
        instanceId: instanceIdRef.current,
        parentId,
        position,
        effect: proxy._effect,
        dependencies: proxy._dependencies?.length
          ? uniqueDependencies
          : undefined,
      };

      uniqueDependencies.forEach(({ stateKey, path }) => {
        const currentMeta =
          getGlobalStore.getState().getShadowMetadata(stateKey, path) || {};
        const signals = [...(currentMeta.signals || []), signalRegistration];

        getGlobalStore.getState().setShadowMetadata(stateKey, path, {
          ...currentMeta,
          signals,
        });
      });

      let displayValue = value;
      if (proxy._effect) {
        try {
          displayValue = new Function(
            'state',
            `return (${proxy._effect})(state)`
          )(value);
        } catch (err) {
          console.error('Error evaluating effect function:', err);
        }
      }

      if (displayValue !== null && typeof displayValue === 'object') {
        displayValue = JSON.stringify(displayValue);
      }
      const textNode = document.createTextNode(String(displayValue ?? ''));
      element.replaceWith(textNode);
      isSetupRef.current = true;
    }, 0);

    return () => {
      clearTimeout(timeoutId);
      if (instanceIdRef.current) {
        uniqueDependencies.forEach(({ stateKey, path }) => {
          const currentMeta =
            getGlobalStore.getState().getShadowMetadata(stateKey, path) || {};
          if (currentMeta.signals) {
            const signals = currentMeta.signals.filter(
              (signal) => signal.instanceId !== instanceIdRef.current
            );
            getGlobalStore.getState().setShadowMetadata(stateKey, path, {
              ...currentMeta,
              signals,
            });
          }
        });
      }
    };
  }, []);

  return createElement('span', {
    ref: elementRef,
    style: { display: 'contents' },
    'data-signal-id': signalId,
  });
}
