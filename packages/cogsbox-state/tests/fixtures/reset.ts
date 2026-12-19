import { pluginStore } from '../../src/pluginStore';
import { getGlobalStore, shadowStateStore } from '../../src/store';

export function resetState() {
  shadowStateStore.clear();
  window.localStorage.clear();
  getGlobalStore.setState({
    initialStateGlobal: {},
    initialStateOptions: {},
    selectedIndicesMap: new Map(),
    stateLog: new Map(),
    pathSubscribers: new Map(),
  });
  pluginStore.setState({
    stateHandlers: new Map(),
    pluginOptions: new Map(),
    hookResults: new Map(),
    registeredPlugins: [],
    registeredPluginsByState: new Map(),
    updateSubscribers: new Set(),
    formUpdateSubscribers: new Set(),
  });
}
