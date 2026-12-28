import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Database,
  FileSpreadsheet,
  FolderOpen,
  History,
  HelpCircle,
  Home,
  LayoutGrid,
  LogOut,
  MailWarning,
  Menu,
  MessageSquarePlus,
  Moon,
  PenSquare,
  RefreshCw,
  Search,
  Settings,
  Share2,
  Shield,
  Sigma,
  SlidersHorizontal,
  Sun,
  Trash2,
  User,
  X,
  Zap,
} from 'lucide-react';
import type {
  ActivityLogEntry,
  AppRoute,
  DataDumpItem,
  StarterTemplate,
  UserProfile,
  WorkbookProject,
} from '../types/sheetcraft';
import { SheetCraftLogo } from './ui/Logo';
import { OreSymbol, OreWordmark } from './ui/OreLogo';
import { STARTER_TEMPLATES } from '../data/templates';
import { computeStorageBytes, formatRelativeTime, formatStorageSize } from '../lib/activity';
import { useDebounce } from '../hooks/useDebounce';
import { SidebarQueryModal } from './SidebarQueryModal';

export type AiToolTab = 'maker' | 'analyst' | 'formula' | 'charts' | 'clean' | 'automations';

interface AppShellProps {
  route: AppRoute;
  activeAiTool?: AiToolTab;
  onNavigate: (route: AppRoute) => void;
  onOpenAiTool: (tool: AiToolTab) => void;
  user: UserProfile;
  projects: WorkbookProject[];
  dataDumps: DataDumpItem[];
  activityLogs: ActivityLogEntry[];
  trashCount: number;
  emailVerified: boolean;
  onResendVerification: () => void;
  onOpenProject: (project: WorkbookProject) => void;
  onUseTemplate: (tpl: StarterTemplate) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onSignOut: () => void;
  onOpenSupport: () => void;
  onOpenPrivacy: () => void;
  children: ReactNode;
}

interface SidebarItem {
  id: string;
  title: string;
  icon: typeof Home;
  route?: AppRoute;
  aiTool?: AiToolTab;
  badge?: number;
}

export function AppShell({
  route,
  activeAiTool = 'maker',
  onNavigate,
  onOpenAiTool,
  user,
  projects,
  dataDumps,
  activityLogs,
  trashCount,
  emailVerified,
  onResendVerification,
  onOpenProject,
  onUseTemplate,
  theme,
  onToggleTheme,
  onSignOut,
  onOpenSupport,
  onOpenPrivacy,
  children,
}: AppShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [queryOpen, setQueryOpen] = useState(false);
  const [toolsExpanded, setToolsExpanded] = useState(() => route === 'ai-maker');
  const [manageExpanded, setManageExpanded] = useState(
    () => route === 'recent' || route === 'shared' || route === 'activity' || route === 'trash'
  );

  // Auto-expand the group containing the currently active route
  useEffect(() => {
    if (route === 'ai-maker') {
      setToolsExpanded(true);
    } else if (route === 'recent' || route === 'shared' || route === 'activity' || route === 'trash') {
      setManageExpanded(true);
    }
  }, [route]);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const avatarRef = useRef<HTMLDivElement>(null);

  const initials = (user.displayName || 'U')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const storageBytes = useMemo(
    () => computeStorageBytes(projects, dataDumps),
    [projects, dataDumps]
  );
  const quotaBytes = user.plan === 'premium' ? 100 * 1024 * 1024 : 10 * 1024 * 1024;
  const storagePct = Math.min(100, Math.round((storageBytes / quotaBytes) * 100));

  // Keyboard shortcut Cmd/Ctrl + K for global search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setNotifOpen(false);
        setAvatarOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (searchOpen) {
      window.setTimeout(() => searchInputRef.current?.focus(), 40);
    } else {
      setSearchQuery('');
    }
  }, [searchOpen]);

  // Close popovers on outside click
  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (avatarRef.current && !avatarRef.current.contains(e.target as Node)) {
        setAvatarOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const coreItems: SidebarItem[] = [
    { id: 'dashboard', title: 'Dashboard', icon: Home, route: 'dashboard' },
    { id: 'projects', title: 'My Spreadsheets', icon: FolderOpen, route: 'projects' },
    { id: 'generator', title: 'Sheet Editor', icon: PenSquare, route: 'generator' },
    { id: 'datadump', title: 'Data Bump', icon: Database, route: 'datadump' },
    { id: 'templates', title: 'Templates', icon: LayoutGrid, route: 'templates' },
  ];

  const navGroups: {
    id: 'tools' | 'manage';
    label: string;
    items: SidebarItem[];
    expanded: boolean;
    toggle: () => void;
    badge?: number;
  }[] = [
    {
      id: 'tools',
      label: 'Tools',
      expanded: toolsExpanded,
      toggle: () => setToolsExpanded((v) => !v),
      items: [
        { id: 'tool-analyst', title: 'AI Data Analyst', icon: BarChart3, aiTool: 'analyst' },
        { id: 'tool-formula', title: 'Formula Generator', icon: Sigma, aiTool: 'formula' },
        { id: 'tool-charts', title: 'Chart Builder', icon: SlidersHorizontal, aiTool: 'charts' },
        { id: 'tool-clean', title: 'Data Cleaning', icon: RefreshCw, aiTool: 'clean' },
        { id: 'tool-auto', title: 'Automations', icon: Zap, aiTool: 'automations' },
      ],
    },
    {
      id: 'manage',
      label: 'Manage',
      expanded: manageExpanded,
      toggle: () => setManageExpanded((v) => !v),
      badge: !manageExpanded && trashCount > 0 ? trashCount : undefined,
      items: [
        { id: 'recent', title: 'Version History', icon: History, route: 'recent' },
        { id: 'shared', title: 'Shared With Me', icon: Share2, route: 'shared' },
        { id: 'activity', title: 'Activity Logs', icon: Activity, route: 'activity' },
        { id: 'trash', title: 'Trash', icon: Trash2, route: 'trash', badge: trashCount || undefined },
      ],
    },
  ];

  const isItemActive = (item: SidebarItem) => {
    if (item.aiTool) {
      return route === 'ai-maker' && activeAiTool === item.aiTool;
    }
    return route === item.route;
  };

  const handleItemClick = (item: SidebarItem) => {
    if (item.aiTool) {
      onOpenAiTool(item.aiTool);
    } else if (item.route) {
      onNavigate(item.route);
    }
    setDrawerOpen(false);
  };

  const debouncedSearchQuery = useDebounce(searchQuery, 180);

  // Global search results across real user data + templates + tools
  const searchResults = useMemo(() => {
    const q = debouncedSearchQuery.trim().toLowerCase();
    const matchedProjects = projects
      .filter((p) => !q || p.title.toLowerCase().includes(q) || p.filename.toLowerCase().includes(q) || p.category.toLowerCase().includes(q))
      .slice(0, 5);
    const matchedDumps = dataDumps
      .filter((d) => !q || d.title.toLowerCase().includes(q) || d.sourceType.toLowerCase().includes(q))
      .slice(0, 3);
    const matchedTemplates = STARTER_TEMPLATES
      .filter((t) => !q || t.title.toLowerCase().includes(q) || t.category.toLowerCase().includes(q))
      .slice(0, 4);
    const allTools: SidebarItem[] = [...coreItems, ...navGroups.flatMap((g) => g.items)];
    const matchedTools = allTools
      .filter((t) => !q || t.title.toLowerCase().includes(q))
      .slice(0, 5);

    return { matchedProjects, matchedDumps, matchedTemplates, matchedTools };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearchQuery, projects, dataDumps]);

  const hasActionableAlert = !emailVerified;

  const renderSidebarContent = (isMobile = false) => {
    const isNarrow = !isMobile && collapsed;

    return (
      <div className="flex flex-col h-full bg-[#F6F4EF] dark:bg-[var(--sc-surface)]">
        {/* Brand + Collapse button */}
        <div
          className={`h-14 px-4 flex items-center ${
            isNarrow ? 'justify-center' : 'justify-between'
          } border-b border-[#E8E5DF] dark:border-[var(--sc-border)] shrink-0`}
        >
          <button
            type="button"
            onClick={() => {
              onNavigate('dashboard');
              setDrawerOpen(false);
            }}
            className="flex items-center gap-2 min-w-0 cursor-pointer"
            title="SheetCraft Home"
          >
            <SheetCraftLogo size={22} className="text-[#252422] dark:text-[#F3F0EA] shrink-0" />
            {!isNarrow && (
              <span className="text-[15px] font-semibold tracking-tight text-[#252422] dark:text-[#F3F0EA] truncate">
                SheetCraft
              </span>
            )}
          </button>

          {isMobile ? (
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close navigation"
              className="w-7 h-7 flex items-center justify-center rounded-lg text-[#77746F] hover:text-[#252422] hover:bg-[#EAE5DC] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              aria-label={isNarrow ? 'Expand sidebar' : 'Collapse sidebar'}
              title={isNarrow ? 'Expand sidebar' : 'Collapse sidebar'}
              className={`${
                isNarrow ? 'hidden' : 'flex'
              } w-7 h-7 items-center justify-center rounded-lg text-[#77746F] hover:text-[#252422] dark:hover:text-[#F3F0EA] hover:bg-[#EAE5DC] dark:hover:bg-white/10 transition-colors cursor-pointer`}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Chunked Navigation (Miller's Law: 5 core items + 2 collapsible groups) */}
        <nav className={`flex-1 overflow-y-auto sc-scroll ${isNarrow ? 'px-2' : 'px-3'} py-4 space-y-5`}>
          <ul className="space-y-0.5">
            {coreItems.map((item) => {
              const Icon = item.icon;
              const active = isItemActive(item);
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleItemClick(item)}
                    title={isNarrow ? item.title : undefined}
                    className={`relative w-full flex items-center ${
                      isNarrow ? 'justify-center px-0' : 'gap-2.5 px-2.5'
                    } h-9 rounded-lg text-[13px] transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#EAE5DC] dark:bg-white/10 text-[#252422] dark:text-[#F3F0EA] font-medium'
                        : 'text-[#66625D] dark:text-[var(--sc-text-muted)] hover:text-[#252422] dark:hover:text-[#F3F0EA] hover:bg-[#EFEBE3] dark:hover:bg-white/[0.06] font-normal'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-[#252422] dark:text-[#F3F0EA]' : 'text-[#77746F] dark:text-[#9A938A]'
                      }`}
                      strokeWidth={1.75}
                    />
                    {!isNarrow && <span className="truncate flex-1 text-left">{item.title}</span>}
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="pt-2 border-t border-[#E8E5DF]/80 dark:border-[var(--sc-border)] space-y-3">
            {navGroups.map((group) => {
              const hasActiveChild = group.items.some((item) => isItemActive(item));
              return (
                <div key={group.id}>
                  {!isNarrow && (
                    <button
                      type="button"
                      onClick={group.toggle}
                      aria-expanded={group.expanded}
                      className={`w-full h-8 px-2.5 rounded-lg flex items-center justify-between gap-2 text-[12.5px] transition-colors cursor-pointer ${
                        hasActiveChild && !group.expanded
                          ? 'text-[#252422] dark:text-[#F3F0EA] font-medium'
                          : 'text-[#77746F] dark:text-[var(--sc-text-subtle)] hover:text-[#252422] dark:hover:text-[#F3F0EA] hover:bg-[#EFEBE3]/70 dark:hover:bg-white/[0.04]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 min-w-0">
                        {group.id === 'tools' ? (
                          <OreWordmark size={13} className="opacity-90" />
                        ) : null}
                        <span className="truncate">{group.label}</span>
                      </span>
                      <span className="flex items-center gap-1.5 shrink-0">
                        {group.badge ? (
                          <span className="text-[11px] font-medium text-[#77746F] tabular-nums">
                            {group.badge}
                          </span>
                        ) : null}
                        <ChevronDown
                          className={`w-3.5 h-3.5 text-[#77746F] transition-transform duration-150 ${
                            group.expanded ? 'rotate-0' : '-rotate-90'
                          }`}
                        />
                      </span>
                    </button>
                  )}

                  {(group.expanded || isNarrow) && (
                    <ul className={`${!isNarrow ? 'mt-1 pl-1' : ''} space-y-0.5`}>
                      {group.items.map((item) => {
                        const Icon = item.icon;
                        const active = isItemActive(item);
                        return (
                          <li key={item.id}>
                            <button
                              type="button"
                              onClick={() => handleItemClick(item)}
                              title={isNarrow ? item.title : undefined}
                              className={`relative w-full flex items-center ${
                                isNarrow ? 'justify-center px-0' : 'gap-2.5 px-2.5'
                              } h-8 rounded-lg text-[13px] transition-colors cursor-pointer whitespace-nowrap ${
                                active
                                  ? 'bg-[#EAE5DC] dark:bg-white/10 text-[#252422] dark:text-[#F3F0EA] font-medium'
                                  : 'text-[#66625D] dark:text-[var(--sc-text-muted)] hover:text-[#252422] dark:hover:text-[#F3F0EA] hover:bg-[#EFEBE3] dark:hover:bg-white/[0.06] font-normal'
                              }`}
                            >
                              {item.id === 'tool-analyst' ? (
                                <OreSymbol size={16} />
                              ) : (
                                <Icon
                                  className={`w-4 h-4 shrink-0 ${
                                    active ? 'text-[#252422] dark:text-[#F3F0EA]' : 'text-[#77746F] dark:text-[#9A938A]'
                                  }`}
                                  strokeWidth={1.75}
                                />
                              )}
                              {!isNarrow && <span className="truncate flex-1 text-left">{item.title}</span>}
                              {!isNarrow && item.badge ? (
                                <span className="text-[11px] font-medium text-[#77746F] dark:text-[#EAE5DC] tabular-nums">
                                  {item.badge}
                                </span>
                              ) : null}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </nav>

        {/* Bottom Section: Settings & Plan Storage (account links live in the top-right profile menu) */}
        <div className="border-t border-[#E8E5DF] dark:border-[var(--sc-border)] p-3 space-y-2 shrink-0">
          {isNarrow && !isMobile && (
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              title="Expand sidebar"
              aria-label="Expand sidebar"
              className="w-full h-8 flex items-center justify-center rounded-lg text-[#77746F] hover:bg-[#EFEBE3] dark:hover:bg-white/10 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setQueryOpen(true);
              setDrawerOpen(false);
            }}
            title={isNarrow ? 'Ask a query' : undefined}
            className={`w-full flex items-center ${
              isNarrow ? 'justify-center px-0' : 'gap-2.5 px-2.5'
            } h-8 rounded-lg text-[13px] transition-colors text-[#66625D] dark:text-[var(--sc-text-muted)] hover:text-[#252422] dark:hover:text-[#F3F0EA] hover:bg-[#EFEBE3] dark:hover:bg-white/[0.06] cursor-pointer`}
          >
            <MessageSquarePlus className="w-4 h-4 shrink-0 text-[#C65D38]" strokeWidth={1.75} />
            {!isNarrow && <span>Send a query</span>}
          </button>

          <button
            type="button"
            onClick={() => {
              onNavigate('settings');
              setDrawerOpen(false);
            }}
            title={isNarrow ? 'Settings' : undefined}
            className={`w-full flex items-center ${
              isNarrow ? 'justify-center px-0' : 'gap-2.5 px-2.5'
            } h-8 rounded-lg text-[13px] transition-colors ${
              route === 'settings'
                ? 'bg-[#EAE5DC] dark:bg-white/10 text-[#252422] dark:text-[#F3F0EA] font-medium'
                : 'text-[#66625D] dark:text-[var(--sc-text-muted)] hover:text-[#252422] dark:hover:text-[#F3F0EA] hover:bg-[#EFEBE3] dark:hover:bg-white/[0.06]'
            } cursor-pointer`}
          >
            <Settings className="w-4 h-4 shrink-0 text-[#77746F]" strokeWidth={1.75} />
            {!isNarrow && <span>Settings</span>}
          </button>

          {!isNarrow && (
            <button
              type="button"
              onClick={() => {
                onNavigate('pricing');
                setDrawerOpen(false);
              }}
              className="w-full mt-2 px-3 py-2 rounded-lg border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-bg)] text-left hover:border-[#D6D1C8] transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between text-[11.5px] font-medium text-[#252422] dark:text-[#F3F0EA] mb-1.5">
                <span className="inline-flex items-center gap-1.5">
                  <Zap className="w-3 h-3 text-[#77746F]" strokeWidth={1.75} />
                  {user.plan === 'premium' ? 'Premium Plan' : 'Free Plan'}
                </span>
                <span className="text-[#77746F] tabular-nums">{storagePct}%</span>
              </div>
              <div className="h-1 w-full rounded-full bg-[#EFEBE3] dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#302A27] dark:bg-[#D4724F] transition-all duration-300"
                  style={{ width: `${Math.max(storageBytes > 0 ? 4 : 0, storagePct)}%` }}
                />
              </div>
              <div className="mt-1.5 text-[11px] text-[#77746F] tabular-nums">
                {formatStorageSize(storageBytes)} of {user.plan === 'premium' ? '100 MB' : '10 MB'}
              </div>
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex bg-[#FAF9F6] dark:bg-[var(--sc-bg)] text-[#252422] dark:text-[var(--sc-text)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[120] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#302A27] focus:text-white focus:text-[13px] focus:font-semibold"
      >
        Skip to main content
      </a>
      {/* Fixed Collapsible Desktop Sidebar */}
      <aside
        className={`hidden lg:flex shrink-0 flex-col border-r border-[#E8E5DF] dark:border-[var(--sc-border)] sticky top-0 h-screen transition-[width] duration-200 ${
          collapsed ? 'w-[68px]' : 'w-[244px]'
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#252422]/30" onClick={() => setDrawerOpen(false)} />
          <aside className="relative w-[264px] max-w-[84vw] h-full border-r border-[#E8E5DF] dark:border-[var(--sc-border)]">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Slim Top Navigation Bar */}
        <header className="h-14 px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4 border-b border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white/95 dark:bg-[var(--sc-surface)]/95 backdrop-blur-md sticky top-0 z-30">
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden w-8 h-8 flex items-center justify-center rounded-lg text-[#252422] dark:text-white hover:bg-[#F2EDE6] dark:hover:bg-white/10 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
          </div>

          {/* Center Global Search Trigger */}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="flex-1 min-w-0 max-w-[440px] h-9 px-2.5 sm:px-3 rounded-lg border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-[#FAF9F6] dark:bg-[var(--sc-bg)] hover:border-[#D0D3DC] transition-colors flex items-center justify-between gap-2 text-left cursor-pointer"
          >
            <span className="flex items-center gap-2 text-[13px] text-[#77746F] min-w-0 truncate">
              <Search className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Search...</span>
            </span>
            <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-white dark:bg-white/10 border border-[#E8E5DF] dark:border-white/10 text-[10px] font-medium text-[#77746F] shrink-0">
              ⌘ K
            </kbd>
          </button>

          {/* Right Utility Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              className="w-8 h-8 rounded-full border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-bg)] flex items-center justify-center text-[#66625D] dark:text-[var(--sc-text-muted)] hover:text-[#252422] dark:hover:text-white transition-colors cursor-pointer"
            >
              {theme === 'light' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Notifications popover */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Notifications"
                className="relative w-8 h-8 rounded-full border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-bg)] flex items-center justify-center text-[#66625D] dark:text-[var(--sc-text-muted)] hover:text-[#252422] dark:hover:text-white transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {hasActionableAlert && (
                  <span
                    aria-label="Action needed"
                    className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#C65D38]"
                  />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-[min(300px,calc(100vw-1.5rem))] rounded-xl border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-surface)] shadow-lg overflow-hidden z-50">
                  <div className="px-3.5 py-2.5 border-b border-[#E8E5DF] dark:border-[var(--sc-border)] flex items-center justify-between">
                    <span className="text-[12px] font-semibold text-[#252422] dark:text-white">
                      Notifications
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        onNavigate('activity');
                      }}
                      className="text-[11px] font-medium text-[#C65D38] hover:underline cursor-pointer"
                    >
                      View all
                    </button>
                  </div>
                  <div className="max-h-[280px] overflow-y-auto divide-y divide-[#F2EDE6] dark:divide-[var(--sc-border)]">
                    {!emailVerified && (
                      <div className="p-3 bg-amber-50/70 dark:bg-amber-500/10 text-[12px]">
                        <p className="font-medium text-amber-800 dark:text-amber-200">
                          Verify your email address
                        </p>
                        <button
                          type="button"
                          onClick={onResendVerification}
                          className="mt-1 text-[11px] font-semibold underline text-amber-900 dark:text-amber-100 cursor-pointer"
                        >
                          Resend link
                        </button>
                      </div>
                    )}
                    {activityLogs.length === 0 ? (
                      <p className="p-4 text-center text-[12px] text-[#77746F]">
                        No notifications yet. Activity from your workspace will appear here.
                      </p>
                    ) : (
                      activityLogs.slice(0, 5).map((item) => (
                        <div key={item.id} className="px-3.5 py-2.5 text-[12px]">
                          <p className="font-medium text-[#252422] dark:text-white truncate">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-[#77746F] truncate">
                            {formatRelativeTime(item.timestamp)}
                            {item.targetName ? ` — ${item.targetName}` : ''}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Avatar menu */}
            <div ref={avatarRef} className="relative">
              <button
                type="button"
                onClick={() => setAvatarOpen((v) => !v)}
                aria-label="Account menu"
                className="w-8 h-8 rounded-full bg-[#F2EDE6] dark:bg-white/10 border border-[#E8E5DF] dark:border-white/10 flex items-center justify-center text-[12px] font-semibold text-[#252422] dark:text-white overflow-hidden cursor-pointer"
              >
                {user.avatarDataUrl ? (
                  <img
                    src={user.avatarDataUrl}
                    alt={user.displayName}
                    width={32}
                    height={32}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  initials.slice(0, 1)
                )}
              </button>

              {avatarOpen && (
                <div className="absolute right-0 mt-2 w-[220px] rounded-xl border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-surface)] shadow-lg overflow-hidden z-50">
                  <div className="px-3.5 py-2.5 border-b border-[#E8E5DF] dark:border-[var(--sc-border)]">
                    <p className="text-[13px] font-semibold text-[#252422] dark:text-white truncate">
                      {user.displayName}
                    </p>
                    <p className="text-[11px] text-[#77746F] truncate">
                      {user.username ? `@${user.username}` : user.email}
                    </p>
                  </div>
                  <div className="p-1">
                    <button
                      type="button"
                      onClick={() => {
                        setAvatarOpen(false);
                        onNavigate('profile');
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[12px] text-[#252422] dark:text-white hover:bg-[#F2EDE6] dark:hover:bg-white/10 cursor-pointer"
                    >
                      <User className="w-3.5 h-3.5 text-[#77746F]" />
                      Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAvatarOpen(false);
                        onNavigate('settings');
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[12px] text-[#252422] dark:text-white hover:bg-[#F2EDE6] dark:hover:bg-white/10 cursor-pointer"
                    >
                      <Settings className="w-3.5 h-3.5 text-[#77746F]" />
                      Settings
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAvatarOpen(false);
                        onOpenSupport();
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[12px] text-[#252422] dark:text-white hover:bg-[#F2EDE6] dark:hover:bg-white/10 cursor-pointer"
                    >
                      <HelpCircle className="w-3.5 h-3.5 text-[#77746F]" />
                      Help & Support
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAvatarOpen(false);
                        onOpenPrivacy();
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[12px] text-[#252422] dark:text-white hover:bg-[#F2EDE6] dark:hover:bg-white/10 cursor-pointer"
                    >
                      <Shield className="w-3.5 h-3.5 text-[#77746F]" />
                      Privacy & Terms
                    </button>
                    <div className="my-1 border-t border-[#E8E5DF] dark:border-[var(--sc-border)]" />
                    <button
                      type="button"
                      onClick={() => {
                        setAvatarOpen(false);
                        onSignOut();
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[12px] text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Email Verification Notice */}
        {!emailVerified && (
          <div className="bg-amber-50 dark:bg-amber-500/10 border-b border-amber-200 dark:border-amber-500/25 px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-[12px] text-amber-800 dark:text-amber-200">
            <div className="flex items-center gap-2">
              <MailWarning className="w-4 h-4 shrink-0" />
              <span>Please verify your email address ({user.email}) to enable full cloud sync.</span>
            </div>
            <button
              type="button"
              onClick={onResendVerification}
              className="font-semibold underline hover:opacity-80 cursor-pointer"
            >
              Resend verification email
            </button>
          </div>
        )}

        <main id="main-content" className="flex-1 min-w-0 bg-[#FAF9F6] dark:bg-[var(--sc-bg)]">{children}</main>
      </div>

      {/* Global Search Command Modal (Cmd/Ctrl + K) */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/35  flex items-start justify-center pt-[12vh] px-4"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-[560px] rounded-2xl border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-surface)] shadow-lg overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 px-4 h-12 border-b border-[#E8E5DF] dark:border-[var(--sc-border)]">
              <Search className="w-4 h-4 text-[#77746F] shrink-0" />
              <input
                id="global-command-search"
                name="globalSearch"
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search spreadsheets, datasets, templates, or tools..."
                className="flex-1 bg-transparent text-[13px] text-[#252422] dark:text-white placeholder:text-[#77746F] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="text-[11px] px-1.5 py-0.5 rounded bg-[#F2EDE6] dark:bg-white/10 text-[#77746F] cursor-pointer"
              >
                ESC
              </button>
            </div>

            <div className="max-h-[380px] overflow-y-auto p-2 space-y-3">
              {searchResults.matchedProjects.length > 0 && (
                <div>
                  <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#77746F]">
                    Spreadsheets
                  </div>
                  {searchResults.matchedProjects.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        onOpenProject(p);
                      }}
                      className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left hover:bg-[#F2EDE6] dark:hover:bg-white/10 cursor-pointer"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <FileSpreadsheet className="w-4 h-4 text-[#77746F] shrink-0" />
                        <span className="text-[13px] font-medium text-[#252422] dark:text-white truncate">
                          {p.title}
                        </span>
                      </span>
                      <span className="text-[11px] text-[#77746F] shrink-0">{p.category}</span>
                    </button>
                  ))}
                </div>
              )}

              {searchResults.matchedDumps.length > 0 && (
                <div>
                  <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#77746F]">
                    Datasets
                  </div>
                  {searchResults.matchedDumps.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        onNavigate('datadump');
                      }}
                      className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left hover:bg-[#F2EDE6] dark:hover:bg-white/10 cursor-pointer"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <Database className="w-4 h-4 text-[#77746F] shrink-0" />
                        <span className="text-[13px] font-medium text-[#252422] dark:text-white truncate">
                          {d.title}
                        </span>
                      </span>
                      <span className="text-[11px] text-[#77746F] uppercase shrink-0">{d.sourceType}</span>
                    </button>
                  ))}
                </div>
              )}

              {searchResults.matchedTemplates.length > 0 && (
                <div>
                  <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#77746F]">
                    Templates
                  </div>
                  {searchResults.matchedTemplates.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        onUseTemplate(t);
                      }}
                      className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left hover:bg-[#F2EDE6] dark:hover:bg-white/10 cursor-pointer"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <LayoutGrid className="w-4 h-4 text-[#77746F] shrink-0" />
                        <span className="text-[13px] font-medium text-[#252422] dark:text-white truncate">
                          {t.title}
                        </span>
                      </span>
                      <span className="text-[11px] text-[#77746F] shrink-0">{t.category}</span>
                    </button>
                  ))}
                </div>
              )}

              {searchResults.matchedTools.length > 0 && (
                <div>
                  <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#77746F]">
                    Tools & Navigation
                  </div>
                  {searchResults.matchedTools.map((tool) => {
                    const Icon = tool.icon;
                    return (
                      <button
                        key={tool.id}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          handleItemClick(tool);
                        }}
                        className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-left hover:bg-[#F2EDE6] dark:hover:bg-white/10 cursor-pointer"
                      >
                        {tool.id === 'ai-maker' || tool.id === 'tool-analyst' ? (
                          <OreSymbol size={16} />
                        ) : (
                          <Icon className="w-4 h-4 text-[#77746F] shrink-0" />
                        )}
                        <span className="text-[13px] text-[#252422] dark:text-white">{tool.title}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {searchResults.matchedProjects.length === 0 &&
                searchResults.matchedDumps.length === 0 &&
                searchResults.matchedTemplates.length === 0 &&
                searchResults.matchedTools.length === 0 && (
                  <p className="py-8 text-center text-[13px] text-[#77746F]">
                    No results found for &ldquo;{searchQuery}&rdquo;.
                  </p>
                )}
            </div>
          </div>
        </div>
      )}
      <SidebarQueryModal
        open={queryOpen}
        defaultName={user.displayName}
        defaultEmail={user.email}
        onClose={() => setQueryOpen(false)}
      />
    </div>
  );
}
