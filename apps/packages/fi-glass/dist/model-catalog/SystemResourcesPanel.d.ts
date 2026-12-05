import { SystemResourcesState } from "./useSystemResources.js";
export type SystemResourcesPanelProps = Pick<SystemResourcesState, 'resources' | 'running' | 'loading' | 'error' | 'refresh' | 'unload' | 'unloading'>;
export declare function SystemResourcesPanel({ resources, running, loading, error, refresh, unload, unloading }: SystemResourcesPanelProps): import("react").JSX.Element;