import { ButtonHTMLAttributes, ReactNode, Ref } from "react";
import { LucideIcon } from "lucide-react";
export type AdminButtonVariant = 'default' | 'primary' | 'ghost' | 'danger';
export type AdminButtonTone = 'danger' | 'on' | 'off' | 'secondary';
export type AdminButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: AdminButtonVariant;
  tone?: AdminButtonTone;
  icon?: LucideIcon;
  loading?: boolean;
  iconOnly?: boolean;
};
export declare function AdminButton({ variant, tone, icon: Icon, loading, iconOnly, className, children, ...rest }: AdminButtonProps): import("react").JSX.Element;
export declare function AdminAlert({ children, action }: {
  children: ReactNode;
  action?: ReactNode;
}): import("react").JSX.Element;
export interface AdminSheetProps {
  onDismiss: () => void;
  labelledBy: string;
  /** 'center' is a dialog; 'side' a slide-over. Both become a full sheet on mobile. */
  placement?: 'center' | 'side';
  /** The module's root class, so its own fields and cards style inside the sheet. */
  className?: string;
  header: ReactNode;
  footer?: ReactNode;
  bodyRef?: Ref<HTMLDivElement>;
  children: ReactNode;
}
export declare function AdminSheet({ onDismiss, labelledBy, placement, className, header, footer, bodyRef, children }: AdminSheetProps): import("react").JSX.Element;