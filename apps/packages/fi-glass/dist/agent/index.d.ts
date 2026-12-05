/**
 * fi-glass/agent — the glass-box agentic UI (Berkelio, element 97).
 *
 * Presentational panels that render the agent's Plan (contract, guard woven in),
 * Steps (live tool-call audit trail) and Sources (evidence), driven by the
 * material-agnostic agent contract in @free-intelligence/core. Components take
 * core-typed data directly; the reducer + state live in core (apps map their
 * transport → AgentStreamEvent and reduce with applyAgentEvent).
 */
import { AgentPanel, AgentPanelProps } from "./AgentPanel.js";
import { PlanChecklist, PlanChecklistProps } from "./PlanChecklist.js";
import { StepsPanel, StepsPanelProps } from "./StepsPanel.js";
import { SourcesPanel, SourcesPanelProps } from "./SourcesPanel.js";
import { AgentIconSet, defaultAgentIcons, resolveIcons, toolIcon } from "./icons.js";
import { ToolCategory, ToolVisualStatus, classifyTool, latestOpenToolIndex, shortToolName, toolVisualStatus } from "./toolClassify.js";
import { AgentClassNames } from "./types.js";
import { AgentConversation, AppHandledError, DEFAULT_TURN_TIMEOUT_MS, PersistError, TurnError, UseAgentConversationOptions, useAgentConversation } from "./useAgentConversation.js";
import { TurnErrorBanner, TurnErrorBannerProps } from "./conversation-surface/components/transcript/TurnErrorBanner.js";
import { AgentConversationSurfaceLayout, AgentConversationSurfaceProps, AutoScrollProps, CollapseProps, ComposerRegionSurface, DictationProps, ImageAttachmentProps, MessageRenderProps, NewConversationProps, SendControlProps, SurfaceComposerProps, SurfaceLayoutProps, SurfaceSlotProps, TranscriptRegionSurface, TurnErrorProps } from "./conversation-surface/types.js";
import { AgentConversationSurface } from "./AgentConversationSurface.js";
import { ScrollToBottomButton, ScrollToBottomButtonProps } from "./ScrollToBottomButton.js";
import { AgentWorkspaceShell, AgentWorkspaceShellApi, AgentWorkspaceShellDensity, AgentWorkspaceShellProps, AgentWorkspaceShellVisual } from "./AgentWorkspaceShell.js";
import { AgentSidebarItem, AgentSidebarItemProps, DestructiveActionSlot, DestructiveActionSlotProps, EditableResourceItem, EditableResourceItemProps, InlineRename, ItemActionSlot, ItemActionSlotProps, UseInlineRenameOptions, useInlineRename } from "./AgentSidebarItem.js";
import { FI_ITEM_ACTION_CLASS, FI_ITEM_META_CLASS, FI_ITEM_SUBTITLE_CLASS, FI_ITEM_TITLE_CLASS, FI_RESOURCE_RENAME_INPUT_CLASS, FI_SIDEBAR_ITEM_CLASS, ensureSidebarItemStyle, useSidebarItemStyle } from "./sidebarItemStyle.js";
import { AgentSidebarSection, AgentSidebarSectionProps } from "./AgentSidebarSection.js";
import { FI_SECTION_CARD_CLASS, FI_SECTION_FOOTER_CLASS, FI_SECTION_HEAD_CLASS, FI_SECTION_SCROLL_CLASS, FI_SECTION_TITLE_CLASS, FI_SIDEBAR_SECTION_CLASS, ensureSidebarSectionStyle, useSidebarSectionStyle } from "./sidebarSectionStyle.js";
import { ensureDensityStyle, useDensityStyle } from "./densityStyle.js";
export { type AgentClassNames, type AgentConversation, AgentConversationSurface, type AgentConversationSurfaceLayout, type AgentConversationSurfaceProps, type AgentIconSet, AgentPanel, type AgentPanelProps, AgentSidebarItem, type AgentSidebarItemProps, AgentSidebarSection, type AgentSidebarSectionProps, AgentWorkspaceShell, type AgentWorkspaceShellApi, type AgentWorkspaceShellDensity, type AgentWorkspaceShellProps, type AgentWorkspaceShellVisual, type AppHandledError, type AutoScrollProps, type CollapseProps, type ComposerRegionSurface, DEFAULT_TURN_TIMEOUT_MS, DestructiveActionSlot, type DestructiveActionSlotProps, type DictationProps, EditableResourceItem, type EditableResourceItemProps, FI_ITEM_ACTION_CLASS, FI_ITEM_META_CLASS, FI_ITEM_SUBTITLE_CLASS, FI_ITEM_TITLE_CLASS, FI_RESOURCE_RENAME_INPUT_CLASS, FI_SECTION_CARD_CLASS, FI_SECTION_FOOTER_CLASS, FI_SECTION_HEAD_CLASS, FI_SECTION_SCROLL_CLASS, FI_SECTION_TITLE_CLASS, FI_SIDEBAR_ITEM_CLASS, FI_SIDEBAR_SECTION_CLASS, type ImageAttachmentProps, type InlineRename, ItemActionSlot, type ItemActionSlotProps, type MessageRenderProps, type NewConversationProps, type PersistError, PlanChecklist, type PlanChecklistProps, ScrollToBottomButton, type ScrollToBottomButtonProps, type SendControlProps, SourcesPanel, type SourcesPanelProps, StepsPanel, type StepsPanelProps, type SurfaceComposerProps, type SurfaceLayoutProps, type SurfaceSlotProps, type ToolCategory, type ToolVisualStatus, type TranscriptRegionSurface, type TurnError, TurnErrorBanner, type TurnErrorBannerProps, type TurnErrorProps, type UseAgentConversationOptions, type UseInlineRenameOptions, classifyTool, defaultAgentIcons, ensureDensityStyle, ensureSidebarItemStyle, ensureSidebarSectionStyle, latestOpenToolIndex, resolveIcons, shortToolName, toolIcon, toolVisualStatus, useAgentConversation, useDensityStyle, useInlineRename, useSidebarItemStyle, useSidebarSectionStyle };