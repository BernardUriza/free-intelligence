import { AdminSheetProps } from "../admin-kit/controls.js";
import "../admin-kit/index.js";
export type PersonaSheetProps = Omit<AdminSheetProps, 'className' | 'bodyRef'>;
export declare function PersonaSheet({ header, footer, ...rest }: PersonaSheetProps): import("react").JSX.Element;