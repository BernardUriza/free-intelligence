import { AdminSheetProps } from "../admin-kit/controls.js";
import "../admin-kit/index.js";
export type ModelSheetProps = Omit<AdminSheetProps, 'className'>;
export declare function ModelSheet(props: ModelSheetProps): import("react").JSX.Element;