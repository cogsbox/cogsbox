import { create } from 'zustand';
import type { StateObject, UpdateTypeDetail } from './CogsState.js';
import type { CogsPlugin } from './plugins.js';
export type ClientActivityEvent = {
  stateKey: string;
  path: string[];
  timestamp: number;
  duration?: number;
} & (
  | { activityType: 'focus'; details: { cursorPosition?: number } }
  | { activityType: 'blur'; details: { duration: number } }
  | {
      activityType: 'input';
      details: {
        value: any;
        inputLength?: number;
        isComposing?: boolean;
        isPasting?: boolean;
        keystrokeCount?: number;
      };
    }
  | {
      activityType: 'select';
      details: {
        selectionStart: number;
        selectionEnd: number;
        selectedText?: string;
      };
    }
  | { activityType: 'hover_enter'; details: { cursorPosition?: number } }
  | { activityType: 'hover_exit'; details: { duration: number } }
  | {
      activityType: 'scroll';
      details: { scrollTop: number; scrollLeft: number };
    }
  | { activityType: 'cursor_move'; details: { cursorPosition: number } }
);

type PluginRegistryStore = {
  stateHandlers: Map<string, StateObject<any>>; // stateKey -> handler
  registerStateHandler: (
    stateKey: string,
    handler: StateObject<any>
  ) => () => void;
  unregisterStateHandler: (stateKey: string) => void;
  registeredPlugins: readonly CogsPlugin<any, any, any, any, any>[];
  registeredPluginsByState: Map<
    string,
    readonly CogsPlugin<any, any, any, any, any>[]
  >;
  getRegisteredPluginsForState: (
    stateKey: string
  ) => readonly CogsPlugin<any, any, any, any, any>[];
  setRegisteredPlugins: (
    plugins: readonly CogsPlugin<any, any, any, any, any>[],
    stateKeys?: readonly string[]
  ) => void;

  // Store options keyed by stateKey and pluginName
  pluginOptions: Map<string, Map<string, any>>; // stateKey -> pluginName -> options
  setPluginOptionsForState: (
    stateKey: string,
    pluginOptions: Record<string, any>
  ) => void;

  // Get all plugin configs for a specific stateKey
  getPluginConfigsForState: (stateKey: string) => Array<{
    plugin: CogsPlugin<any, any, any, any, any>;
    options: any;
  }>;
  updateSubscribers: Set<(update: UpdateTypeDetail) => void>;
  subscribeToUpdates: (
    callback: (update: UpdateTypeDetail) => void
  ) => () => void;
  notifyUpdate: (update: UpdateTypeDetail) => void;
  formUpdateSubscribers: Set<(event: ClientActivityEvent) => void>;
  subscribeToFormUpdates: (
    callback: (event: ClientActivityEvent) => void
  ) => () => void;
  notifyFormUpdate: (event: ClientActivityEvent) => void;
  hookResults: Map<string, Map<string, any>>; // stateKey -> pluginName -> hook
  setHookResult: (stateKey: string, pluginName: string, data: any) => void;
  getHookResult: (stateKey: string, pluginName: string) => any | undefined;
  removeHookResult: (stateKey: string, pluginName: string) => void;
};

// Each mounted consumer owns one registration, even when handlers are shared.
const stateHandlerRegistrations = new Map<
  string,
  Map<symbol, StateObject<any>>
>();

export const pluginStore = create<PluginRegistryStore>((set, get) => ({
  stateHandlers: new Map(),
  registerStateHandler: (stateKey, handler) => {
    const registrations =
      (get().stateHandlers.has(stateKey)
        ? stateHandlerRegistrations.get(stateKey)
        : undefined) ?? new Map<symbol, StateObject<any>>();
    const token = Symbol();
    registrations.set(token, handler);
    stateHandlerRegistrations.set(stateKey, registrations);
    set((state) => {
      const newMap = new Map(state.stateHandlers);
      newMap.set(stateKey, handler);
      return { stateHandlers: newMap };
    });
    return () => {
      if (
        stateHandlerRegistrations.get(stateKey) !== registrations ||
        !registrations.delete(token)
      )
        return;
      if (registrations.size === 0) {
        get().unregisterStateHandler(stateKey);
      } else {
        const remainingHandler = Array.from(registrations.values()).pop()!;
        set((state) => {
          if (state.stateHandlers.get(stateKey) === remainingHandler)
            return state;
          const stateHandlers = new Map(state.stateHandlers);
          stateHandlers.set(stateKey, remainingHandler);
          return { stateHandlers };
        });
      }
    };
  },
  unregisterStateHandler: (stateKey) => {
    stateHandlerRegistrations.delete(stateKey);
    set((state) => {
      const stateHandlers = new Map(state.stateHandlers);
      const pluginOptions = new Map(state.pluginOptions);
      const hookResults = new Map(state.hookResults);
      stateHandlers.delete(stateKey);
      pluginOptions.delete(stateKey);
      hookResults.delete(stateKey);
      return { stateHandlers, pluginOptions, hookResults };
    });
  },
  registeredPlugins: [],
  registeredPluginsByState: new Map(),
  pluginOptions: new Map(),

  getRegisteredPluginsForState: (stateKey) =>
    get().registeredPluginsByState.get(stateKey) ?? get().registeredPlugins,
  setRegisteredPlugins: (plugins, stateKeys) => {
    if (!stateKeys) {
      set({ registeredPlugins: plugins });
      return;
    }
    set((state) => {
      const registeredPluginsByState = new Map(state.registeredPluginsByState);
      for (const stateKey of stateKeys) {
        registeredPluginsByState.set(stateKey, plugins);
      }
      return { registeredPluginsByState };
    });
  },

  setPluginOptionsForState: (stateKey, pluginOptions) =>
    set((state) => {
      const newMap = new Map(state.pluginOptions);
      const statePluginMap = new Map();

      // Store each plugin's options
      Object.entries(pluginOptions).forEach(([pluginName, options]) => {
        // Only store if this is actually a registered plugin
        if (
          state
            .getRegisteredPluginsForState(stateKey)
            .some((p) => p.name === pluginName)
        ) {
          statePluginMap.set(pluginName, options);
        }
      });

      if (statePluginMap.size > 0) {
        newMap.set(stateKey, statePluginMap);
      }

      return { pluginOptions: newMap };
    }),

  getPluginConfigsForState: (stateKey) => {
    const state = get();
    const stateOptions = state.pluginOptions.get(stateKey);
    if (!stateOptions) return [];

    return state
      .getRegisteredPluginsForState(stateKey)
      .map((plugin) => {
        const options = stateOptions.get(plugin.name);
        if (options !== undefined) {
          return { plugin, options };
        }
        return null;
      })
      .filter(Boolean) as Array<{
      plugin: CogsPlugin<any, any, any, any, any>;
      options: any;
    }>;
  },
  updateSubscribers: new Set(),
  subscribeToUpdates: (callback) => {
    const subscribers = get().updateSubscribers;
    subscribers.add(callback);
    // Return an unsubscribe function
    return () => {
      get().updateSubscribers.delete(callback);
    };
  },
  notifyUpdate: (update) => {
    // Call all registered subscribers with the update details
    get().updateSubscribers.forEach((callback) => callback(update));
  },
  formUpdateSubscribers: new Set(),
  subscribeToFormUpdates: (callback) => {
    const subscribers = get().formUpdateSubscribers;
    subscribers.add(callback);
    return () => {
      get().formUpdateSubscribers.delete(callback);
    };
  },
  notifyFormUpdate: (event) => {
    get().formUpdateSubscribers.forEach((callback) => callback(event));
  },
  hookResults: new Map(),

  setHookResult: (stateKey, pluginName, data) =>
    set((state) => {
      const next = new Map(state.hookResults);
      const byPlugin = new Map(next.get(stateKey) ?? new Map());
      if (data === undefined) byPlugin.delete(pluginName);
      else byPlugin.set(pluginName, data);
      if (byPlugin.size > 0) next.set(stateKey, byPlugin);
      else next.delete(stateKey);
      return { hookResults: next };
    }),

  getHookResult: (stateKey, pluginName) =>
    get().hookResults.get(stateKey)?.get(pluginName),

  removeHookResult: (stateKey, pluginName) =>
    set((state) => {
      const next = new Map(state.hookResults);
      const byPlugin = new Map(next.get(stateKey) ?? new Map());
      byPlugin.delete(pluginName);
      if (byPlugin.size > 0) next.set(stateKey, byPlugin);
      else next.delete(stateKey);
      return { hookResults: next };
    }),
}));
