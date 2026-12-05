import { AvailabilityTabProps } from "./tab.js";
export type AvailabilityTab = 'weekly' | 'exceptions' | 'rules' | 'templates' | 'preview';
export interface AvailabilityEditorProps extends AvailabilityTabProps {
  tabs?: AvailabilityTab[];
  theme?: 'dark' | 'light';
}
export declare function AvailabilityEditor({ form, disabled, zone, tabs, theme }: AvailabilityEditorProps): import("react").JSX.Element;