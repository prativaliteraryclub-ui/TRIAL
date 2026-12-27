import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { onAuthStateChanged } from 'firebase/auth';
import {
  auth,
  deleteAuthUserOnly,
  normalizeHandle,
  resendVerificationEmail,
  signOutUser,
} from './lib/firebase';
import {
  appendActivityLog,
  clearActivityLogs,
  loadActivityLogs,
  loadTrashedProjects,
  saveTrashedProjects,
} from './lib/activity';
import type {
  ActivityLogEntry,
  AppRoute,
  BillingCycle,
  DashboardPalette,
  DataDumpItem,
  SharedSpreadsheet,
  StarterTemplate,
  ThemeMode,
  TrashedProject,
  UserProfile,
  Workbook,
  WorkbookProject,
} from './types/sheetcraft';
import { STARTER_TEMPLATES } from './data/templates';
import { countFormulas, countRows } from './lib/formulaEngine';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { AiMakerPage } from './pages/AiMakerPage';
import { GeneratorPage } from './pages/GeneratorPage';
import { DataDumpPage } from './pages/DataDumpPage';
import { SharedPage } from './pages/SharedPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { TemplatesPage } from './pages/TemplatesPage';
import { RecentFilesPage } from './pages/RecentFilesPage';
import { ActivityLogsPage } from './pages/ActivityLogsPage';
import { TrashPage } from './pages/TrashPage';
import { PricingPage } from './pages/PricingPage';
import { ProfilePage } from './pages/ProfilePage';
import { SettingsPage } from './pages/SettingsPage';
import { AppShell, type AiToolTab } from './components/AppShell';
import { LegalSupportModal } from './components/ui/LegalSupportModal';
import { DeleteAccountModal } from './components/ui/DeleteAccountModal';
import { ToastStack, type ToastMessage } from './components/ui/ToastStack';
import { SheetCraftLogo } from './components/ui/Logo';
import { OreSymbol } from './components/ui/OreLogo';
import { triggerStartupSound } from './lib/startupSound';
import { NotFoundPage } from './pages/NotFoundPage';
import { CookieConsentBanner } from './components/ui/CookieConsentBanner';
import {
  getCookieConsent,
  setCookieConsent,
  trackEvent,
  updateCanonicalUrl,
} from './lib/analytics';

const KNOWN_PATHS = new Set([
  '/',
  '/index.html',
  '/auth',
  '/dashboard',
  '/app',
  '/pricing',
  '/templates',
  '/privacy',
  '/faq',
]);

const LS_THEME = 'sheetcraft_theme';
const LS_PALETTE = 'sheetcraft_palette';

function makeBlankWorkbook(): Workbook {
  return {
    title: 'Untitled Workbook',
    filename: 'Untitled_Workbook.xlsx',
    category: 'Business',
    summary: 'Fresh blank spreadsheet with editable cells and live formulas.',
    sheets: [
      {
        name: 'Sheet 1',
        columns: [
          { key: 'item', header: 'Item', width: 22, format: 'text' },
          { key: 'qty', header: 'Quantity', width: 14, format: 'number' },
          { key: 'rate', header: 'Unit Cost', width: 15, format: 'currency' },
          { key: 'total', header: 'Total', width: 16, format: 'currency' },
        ],
        rows: [
          ['Line Item 1', '1', '120', '=B2*C2'],
          ['Line Item 2', '2', '85', '=B3*C3'],
          ['', '', '', ''],
          ['Total', '=SUM(B2:B4)', '', '=SUM(D2:D4)'],
        ],
      },
    ],
  };
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>('landing');
  const [enteringWorkspace, setEnteringWorkspace] = useState(false);
  const [introExpanding, setIntroExpanding] = useState(() => {
    if (typeof window === 'undefined') return false;
    return !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  });
  const [activeAiTool, setActiveAiTool] = useState<AiToolTab>('maker');
  const [authInitialMode, setAuthInitialMode] = useState<'signin' | 'signup'>('signup');
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    if (!introExpanding) return;
    const t = window.setTimeout(() => setIntroExpanding(false), 980);
    return () => window.clearTimeout(t);
  }, [introExpanding]);

  useEffect(() => triggerStartupSound(), []);

  const [isNotFound, setIsNotFound] = useState(() => {
    if (typeof window === 'undefined') return false;
    const p = window.location.pathname.replace(/\/+$/, '') || '/';
    return !KNOWN_PATHS.has(p);
  });

  const [cookieBannerOpen, setCookieBannerOpen] = useState(() => {
    if (typeof window === 'undefined') return false;
    return getCookieConsent() === null;
  });

  useEffect(() => {
    if (isNotFound) {
      updateCanonicalUrl(window.location.pathname);
      document.title = 'Page Not Found — SheetCraft';
      return;
    }
    const routePath = route === 'landing' ? '/' : `/${route}`;
    updateCanonicalUrl(routePath);
    trackEvent('page_view', { route });
    if (route === 'landing') {
      document.title = 'SheetCraft — AI Spreadsheet Builder with Live Formulas';
    }
  }, [route, isNotFound]);

  const enterWorkspaceWithTransition = useCallback(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setRoute('dashboard');
      return;
    }
    setEnteringWorkspace(true);
    setRoute('dashboard');
    window.setTimeout(() => {
      setEnteringWorkspace(false);
    }, 820);
  }, []);
  const [emailVerified, setEmailVerified] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [projects, setProjects] = useState<WorkbookProject[]>([]);
  const [dataDumps, setDataDumps] = useState<DataDumpItem[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLogEntry[]>([]);
  const [trashedProjects, setTrashedProjects] = useState<TrashedProject[]>([]);
  const [activeWorkbook, setActiveWorkbook] = useState<Workbook>(() => STARTER_TEMPLATES[0].workbook);
  const [activeProjectId, setActiveProjectId] = useState<string | undefined>(undefined);

  // Appearance preferences
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem(LS_THEME);
    return saved === 'dark' ? 'dark' : 'light';
  });
  const [palette, setPalette] = useState<DashboardPalette>(() => {
    const saved = localStorage.getItem(LS_PALETTE);
    if (saved === 'pastel' || saved === 'ocean' || saved === 'mono') return saved;
    return 'sage';
  });

  // Modals & Toasts
  const [legalOpen, setLegalOpen] = useState(false);
  const [legalTab, setLegalTab] = useState<'support' | 'privacy'>('support');
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const toast = useCallback((tone: ToastMessage['tone'], title: string, description?: string) => {
    const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, tone, title, description }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3600);
  }, []);

  const logActivity = useCallback(
    (entry: {
      type: ActivityLogEntry['type'];
      title: string;
      detail: string;
      targetName?: string;
    }) => {
      if (!user?.uid) return;
      const updated = appendActivityLog(user.uid, entry);
      setActivityLogs(updated);
    },
    [user?.uid]
  );

  // Sync dark class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem(LS_THEME, theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem(LS_PALETTE, palette);
  }, [palette]);

  // Subscribe to Firebase Auth only — enforce strict email verification, no Firestore reads/writes
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      const isGoogleUser = Boolean(fbUser?.providerData.some((p) => p.providerId === 'google.com'));
      const isPhoneUser = Boolean(fbUser?.providerData.some((p) => p.providerId === 'phone'));
      if (!fbUser || (!fbUser.emailVerified && !isGoogleUser && !isPhoneUser)) {
        setUser(null);
        setEmailVerified(false);
        setProjects([]);
        setDataDumps([]);
        setActivityLogs([]);
        setTrashedProjects([]);
        setAuthReady(true);
        return;
      }

      const resolvedEmail = fbUser.email || '';
      const phoneLabel = fbUser.phoneNumber || '';
      const phoneDigits = phoneLabel.replace(/\D/g, '');
      const emailPrefix = resolvedEmail
        ? resolvedEmail.split('@')[0]?.replace(/[^a-zA-Z0-9._-]/g, '') || 'user'
        : phoneLabel || 'user';
      const resolvedHandle = resolvedEmail
        ? normalizeHandle(emailPrefix) || 'user'
        : phoneDigits
        ? normalizeHandle(`user_${phoneDigits.slice(-6)}`) || 'user'
        : 'user';
      const resolved: UserProfile = {
        uid: fbUser.uid,
        email: resolvedEmail || phoneLabel,
        displayName: fbUser.displayName?.trim() || emailPrefix,
        username: resolvedHandle,
        plan: 'free',
        onboardingComplete: true,
        themeMode: theme,
        dashboardPalette: palette,
        defaultCurrency: 'USD',
      };

      setEmailVerified(true);
      setUser(resolved);
      setActivityLogs(loadActivityLogs(fbUser.uid));
      setTrashedProjects(loadTrashedProjects(fbUser.uid));
      setAuthReady(true);
    });
    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openLegal = (tab: 'support' | 'privacy') => {
    setLegalTab(tab);
    setLegalOpen(true);
  };

  const handleOpenAiTool = (tool: AiToolTab) => {
    setActiveAiTool(tool);
    setRoute('ai-maker');
  };

  const handleToggleTheme = () => {
    const next: ThemeMode = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    if (user) {
      setUser({ ...user, themeMode: next });
    }
  };

  const handlePaletteChange = (next: DashboardPalette) => {
    setPalette(next);
    if (user) {
      setUser({ ...user, dashboardPalette: next });
    }
  };

  const handleSaveProject = async (wb: Workbook) => {
    if (!user) {
      setRoute('auth');
      return;
    }

    const isExisting = Boolean(activeProjectId && projects.some((p) => p.id === activeProjectId));
    if (!isExisting && user.plan === 'free' && projects.length >= 3) {
      toast(
        'info',
        'Free plan limit reached (3 projects)',
        'Delete an existing project or review Premium for unlimited saved workbooks.'
      );
      setRoute('pricing');
      return;
    }

    const id = isExisting ? activeProjectId! : `wb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const now = new Date().toISOString();
    const existingProj = projects.find((p) => p.id === id);

    const project: WorkbookProject = {
      id,
      ownerUid: user.uid,
      title: wb.title,
      filename: wb.filename,
      category: wb.category || 'Business',
      summary: wb.summary || '',
      starred: existingProj?.starred ?? false,
      sheetCount: wb.sheets.length,
      rowCount: countRows(wb.sheets),
      formulaCount: countFormulas(wb.sheets),
      sheets: wb.sheets,
      createdAt: existingProj?.createdAt || now,
      updatedAt: now,
      lastOpenedAt: now,
    };

    setProjects((prev) => [project, ...prev.filter((p) => p.id !== id)]);
    setActiveProjectId(id);

    logActivity({
      type: 'created',
      title: isExisting ? 'Spreadsheet updated' : 'Spreadsheet saved',
      detail: `${project.sheetCount} tabs, ${project.rowCount} rows`,
      targetName: project.title,
    });
    toast('success', 'Saved for this session', project.title);
  };

  const handleOpenProject = (proj: WorkbookProject) => {
    setActiveProjectId(proj.id);
    setActiveWorkbook({
      title: proj.title,
      filename: proj.filename,
      category: proj.category,
      summary: proj.summary,
      sheets: JSON.parse(JSON.stringify(proj.sheets)),
    });
    const updatedProj = { ...proj, lastOpenedAt: new Date().toISOString() };
    setProjects((prev) => prev.map((p) => (p.id === proj.id ? updatedProj : p)));
    setRoute('generator');
  };

  const handleRenameProject = async (proj: WorkbookProject, newTitle: string) => {
    const next = {
      ...proj,
      title: newTitle,
      filename: `${newTitle.replace(/[^a-zA-Z0-9_-]+/g, '_')}.xlsx`,
      updatedAt: new Date().toISOString(),
    };
    setProjects((prev) => prev.map((p) => (p.id === proj.id ? next : p)));
    logActivity({
      type: 'renamed',
      title: 'Spreadsheet renamed',
      detail: `Renamed from ${proj.title}`,
      targetName: newTitle,
    });
    toast('success', 'Renamed workbook', newTitle);
  };

  const handleDuplicateProject = async (proj: WorkbookProject) => {
    if (!user) return;
    if (user.plan === 'free' && projects.length >= 3) {
      toast('info', 'Free limit reached', 'Upgrade to Premium for unlimited saved workbooks.');
      setRoute('pricing');
      return;
    }
    const now = new Date().toISOString();
    const copy: WorkbookProject = {
      ...proj,
      id: `wb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: `${proj.title} (Copy)`,
      filename: proj.filename.replace(/\.xlsx$/i, '_Copy.xlsx'),
      starred: false,
      createdAt: now,
      updatedAt: now,
      lastOpenedAt: now,
    };
    setProjects((prev) => [copy, ...prev]);
    logActivity({
      type: 'duplicated',
      title: 'Spreadsheet duplicated',
      detail: `Copied from ${proj.title}`,
      targetName: copy.title,
    });
    toast('success', 'Workbook duplicated', copy.title);
  };

  const handleMoveToTrash = async (proj: WorkbookProject) => {
    if (!user) return;
    setProjects((prev) => prev.filter((p) => p.id !== proj.id));
    if (activeProjectId === proj.id) setActiveProjectId(undefined);
    const trashed: TrashedProject = { ...proj, deletedAt: new Date().toISOString() };
    const nextTrash = [trashed, ...trashedProjects.filter((t) => t.id !== proj.id)];
    setTrashedProjects(nextTrash);
    saveTrashedProjects(user.uid, nextTrash);
    logActivity({
      type: 'deleted',
      title: 'Moved to Trash',
      detail: 'Available to restore from Trash',
      targetName: proj.title,
    });
    toast('info', 'Moved to Trash', `${proj.title} can be restored from Trash.`);
  };

  const handleRestoreFromTrash = async (item: TrashedProject) => {
    if (!user) return;
    if (user.plan === 'free' && projects.length >= 3) {
      toast('info', 'Free limit reached', 'Remove a saved workbook or upgrade to restore this file.');
      return;
    }
    const { deletedAt: _deletedAt, ...restored } = item;
    const refreshed: WorkbookProject = { ...restored, updatedAt: new Date().toISOString() };
    const nextTrash = trashedProjects.filter((t) => t.id !== item.id);
    setTrashedProjects(nextTrash);
    saveTrashedProjects(user.uid, nextTrash);
    setProjects((prev) => [refreshed, ...prev.filter((p) => p.id !== refreshed.id)]);
    logActivity({
      type: 'restored',
      title: 'Spreadsheet restored',
      detail: 'Recovered from Trash',
      targetName: refreshed.title,
    });
    toast('success', 'Spreadsheet restored', refreshed.title);
  };

  const handleDeletePermanently = (id: string) => {
    if (!user) return;
    const nextTrash = trashedProjects.filter((t) => t.id !== id);
    setTrashedProjects(nextTrash);
    saveTrashedProjects(user.uid, nextTrash);
    toast('info', 'Deleted permanently');
  };

  const handleEmptyTrash = () => {
    if (!user) return;
    setTrashedProjects([]);
    saveTrashedProjects(user.uid, []);
    toast('info', 'Trash emptied');
  };

  const handleUseTemplate = (tpl: StarterTemplate) => {
    setActiveProjectId(undefined);
    setActiveWorkbook(JSON.parse(JSON.stringify(tpl.workbook)));
    if (user && user.onboardingComplete) {
      setRoute('generator');
      toast('info', 'Template loaded', `Opened ${tpl.title} in Sheet Editor.`);
    } else {
      setAuthInitialMode('signup');
      setRoute('auth');
    }
  };

  const handleSaveDataDump = async (
    title: string,
    rawContent: string,
    sourceType: DataDumpItem['sourceType'],
    instruction?: string
  ) => {
    if (!user) return;
    const now = new Date().toISOString();
    const item: DataDumpItem = {
      id: `dd_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      ownerUid: user.uid,
      title,
      sourceType,
      rawContent,
      instruction,
      status: 'saved',
      createdAt: now,
      updatedAt: now,
    };
    setDataDumps((prev) => [item, ...prev]);
  };

  const handleDeleteAccount = async () => {
    setDeleteLoading(true);
    setDeleteError(null);
    try {
      await deleteAuthUserOnly();
      localStorage.removeItem(LS_THEME);
      localStorage.removeItem(LS_PALETTE);
      setDeleteOpen(false);
      setUser(null);
      setEmailVerified(false);
      setProjects([]);
      setDataDumps([]);
      setActivityLogs([]);
      setTrashedProjects([]);
      setAuthInitialMode('signin');
      setRoute('auth');
      toast('success', 'Account deleted', 'Your SheetCraft account has been removed.');
    } catch (err: unknown) {
      setDeleteError(err instanceof Error ? err.message : 'Failed to delete account.');
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleResetPreferences = () => {
    setTheme('light');
    setPalette('sage');
    if (user) {
      setUser({ ...user, themeMode: 'light' as ThemeMode, dashboardPalette: 'sage' as DashboardPalette, defaultCurrency: 'USD' });
    }
    toast('info', 'Preferences reset', 'Restored default Light appearance and USD formatting.');
  };

  const needsOnboarding = Boolean(user && (!user.onboardingComplete || !user.username));
  const isWorkspaceReady = Boolean(user && !needsOnboarding);

  if (!authReady) {
    return (
      <div className="min-h-[100dvh] bg-[var(--sc-bg)] flex items-center justify-center overflow-hidden">
        <motion.div
          initial={{ scale: 0.86, opacity: 0.5 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="w-[82vw] max-w-[440px] h-[44vh] rounded-[28px] border border-[var(--sc-border)] bg-[var(--sc-surface)] flex items-center justify-center shadow-[0_20px_60px_-28px_rgba(37,36,34,0.18)]"
        >
          <div className="flex items-center gap-3">
            <SheetCraftLogo size={30} className="text-[var(--sc-text)]" />
            <span className="text-[22px] font-bold tracking-[-0.03em] text-[var(--sc-text)]">
              SheetCraft
            </span>
          </div>
        </motion.div>
      </div>
    );
  }

  if (isNotFound) {
    return (
      <>
        <NotFoundPage
          onGoHome={() => {
            window.history.replaceState({}, '', '/');
            setIsNotFound(false);
            setRoute('landing');
          }}
          onGoWorkspace={
            isWorkspaceReady
              ? () => {
                  window.history.replaceState({}, '', '/');
                  setIsNotFound(false);
                  enterWorkspaceWithTransition();
                }
              : undefined
          }
        />
        <CookieConsentBanner
          visible={cookieBannerOpen}
          onAcceptAll={() => {
            setCookieConsent('accepted');
            setCookieBannerOpen(false);
          }}
          onEssentialOnly={() => {
            setCookieConsent('essential');
            setCookieBannerOpen(false);
          }}
          onOpenPrivacy={() => openLegal('privacy')}
        />
        <LegalSupportModal
          open={legalOpen}
          tab={legalTab}
          onTabChange={setLegalTab}
          onClose={() => setLegalOpen(false)}
        />
      </>
    );
  }

  return (
    <>
      {route === 'landing' && (
        <LandingPage
          theme={theme}
          onToggleTheme={handleToggleTheme}
          isAuthenticated={isWorkspaceReady}
          onGetStarted={() => {
            if (isWorkspaceReady) {
              enterWorkspaceWithTransition();
            } else if (needsOnboarding) {
              setRoute('auth');
            } else {
              setAuthInitialMode('signup');
              setRoute('auth');
            }
          }}
          onSignIn={() => {
            if (isWorkspaceReady) {
              enterWorkspaceWithTransition();
            } else if (needsOnboarding) {
              setRoute('auth');
            } else {
              setAuthInitialMode('signin');
              setRoute('auth');
            }
          }}
          onUseTemplate={handleUseTemplate}
          onSelectPlan={(_plan, _cycle: BillingCycle) => {
            if (isWorkspaceReady) {
              setRoute('pricing');
            } else {
              setAuthInitialMode('signup');
              setRoute('auth');
            }
          }}
          onOpenSupport={() => openLegal('support')}
          onOpenPrivacy={() => openLegal('privacy')}
          onToast={toast}
        />
      )}

      {(route === 'auth' || (route !== 'landing' && !isWorkspaceReady)) && (
        <AuthPage
          existingUser={needsOnboarding ? user : null}
          initialMode={authInitialMode}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onBackToLanding={() => setRoute('landing')}
          onNavigateSection={(sectionId) => {
            setRoute('landing');
            window.setTimeout(() => {
              const el = document.getElementById(sectionId);
              if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 60);
          }}
          onAuthComplete={(profile) => {
            setEmailVerified(true);
            setUser(profile);
            setActivityLogs(loadActivityLogs(profile.uid));
            setTrashedProjects(loadTrashedProjects(profile.uid));
            enterWorkspaceWithTransition();
          }}
          onOpenSupport={() => openLegal('support')}
          onOpenPrivacy={() => openLegal('privacy')}
          onToast={toast}
        />
      )}

      {route !== 'landing' && route !== 'auth' && isWorkspaceReady && user && (
        <AppShell
          route={route}
          activeAiTool={activeAiTool}
          onNavigate={setRoute}
          onOpenAiTool={handleOpenAiTool}
          user={user}
          projects={projects}
          dataDumps={dataDumps}
          activityLogs={activityLogs}
          trashCount={trashedProjects.length}
          emailVerified={emailVerified}
          onResendVerification={async () => {
            try {
              await resendVerificationEmail();
              toast('success', 'Verification sent', `Check ${user.email} for your confirmation link.`);
            } catch {
              toast('error', 'Could not send email', 'Please wait a moment and try again.');
            }
          }}
          onOpenProject={handleOpenProject}
          onUseTemplate={handleUseTemplate}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onSignOut={async () => {
            await signOutUser();
            setUser(null);
            setEmailVerified(false);
            setProjects([]);
            setDataDumps([]);
            setAuthInitialMode('signin');
            setRoute('auth');
            toast('info', 'Signed out');
          }}
          onOpenSupport={() => openLegal('support')}
          onOpenPrivacy={() => openLegal('privacy')}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`${route}-${activeAiTool}`}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="w-full"
            >
          {route === 'dashboard' && (
            <DashboardPage
              user={user}
              projects={projects}
              dataDumps={dataDumps}
              activityLogs={activityLogs}
              onCreateBlankSheet={() => {
                setActiveProjectId(undefined);
                setActiveWorkbook(makeBlankWorkbook());
                setRoute('generator');
              }}
              onOpenProject={handleOpenProject}
              onRenameProject={handleRenameProject}
              onDuplicateProject={handleDuplicateProject}
              onDeleteProject={handleMoveToTrash}
              onImportWorkbook={(wb) => {
                setActiveProjectId(undefined);
                setActiveWorkbook(wb);
                setRoute('generator');
              }}
              onSaveDataDump={handleSaveDataDump}
              onOpenAiTool={handleOpenAiTool}
              onNavigate={setRoute}
              onLogActivity={logActivity}
              onToast={toast}
            />
          )}

          {route === 'ai-maker' && (
            <AiMakerPage
              user={user}
              activeTool={activeAiTool}
              onToolChange={setActiveAiTool}
              projects={projects}
              activeWorkbook={activeWorkbook}
              onWorkbookReady={(wb) => {
                setActiveProjectId(undefined);
                setActiveWorkbook(wb);
                setRoute('generator');
              }}
              onSaveDataDump={handleSaveDataDump}
              onLogActivity={logActivity}
              onToast={toast}
            />
          )}

          {route === 'generator' && (
            <GeneratorPage
              user={user}
              workbook={activeWorkbook}
              activeProjectId={activeProjectId}
              dataDumps={dataDumps}
              onWorkbookChange={setActiveWorkbook}
              onSaveProject={handleSaveProject}
              onToast={toast}
            />
          )}

          {route === 'datadump' && (
            <DataDumpPage
              user={user}
              dataDumps={dataDumps}
              onSaveDump={handleSaveDataDump}
              onDeleteDump={async (id) => {
                setDataDumps((prev) => prev.filter((d) => d.id !== id));
                toast('info', 'Dataset deleted');
              }}
              onOpenWorkbook={(wb) => {
                setActiveProjectId(undefined);
                setActiveWorkbook(wb);
                setRoute('generator');
              }}
              onToast={toast}
            />
          )}

          {route === 'shared' && (
            <SharedPage
              user={user}
              projects={projects}
              onUsernameUpdated={(handle) => {
                setUser({ ...user, username: handle });
              }}
              onAcceptAndSave={async (share: SharedSpreadsheet) => {
                await handleSaveProject({
                  title: share.title,
                  filename: share.filename,
                  category: share.category,
                  summary: share.note || 'Accepted shared workbook',
                  sheets: share.sheets,
                });
                logActivity({
                  type: 'shared',
                  title: 'Shared spreadsheet accepted',
                  detail: `From @${share.fromUsername || share.fromName}`,
                  targetName: share.title,
                });
              }}
              onOpenWorkbook={(wb) => {
                setActiveProjectId(undefined);
                setActiveWorkbook(wb);
                setRoute('generator');
              }}
              onToast={toast}
            />
          )}

          {route === 'projects' && (
            <ProjectsPage
              user={user}
              projects={projects}
              trashItems={trashedProjects}
              onCreateBlank={() => {
                setActiveProjectId(undefined);
                setActiveWorkbook(makeBlankWorkbook());
                setRoute('generator');
              }}
              onUploadImport={() => handleOpenAiTool('clean')}
              onOpenProject={handleOpenProject}
              onDuplicate={handleDuplicateProject}
              onToggleStar={async (proj) => {
                const next = { ...proj, starred: !proj.starred };
                setProjects((prev) => prev.map((p) => (p.id === proj.id ? next : p)));
              }}
              onRename={handleRenameProject}
              onDelete={handleMoveToTrash}
              onOpenTrash={() => setRoute('trash')}
              onOpenShared={() => setRoute('shared')}
              onToast={toast}
            />
          )}

          {route === 'templates' && <TemplatesPage onUseTemplate={handleUseTemplate} />}

          {route === 'recent' && (
            <RecentFilesPage
              user={user}
              projects={projects}
              onOpenProject={handleOpenProject}
              onToast={toast}
            />
          )}

          {route === 'activity' && (
            <ActivityLogsPage
              logs={activityLogs}
              onClearLogs={() => {
                clearActivityLogs(user.uid);
                setActivityLogs([]);
                toast('info', 'Activity logs cleared');
              }}
            />
          )}

          {route === 'trash' && (
            <TrashPage
              items={trashedProjects}
              onRestore={handleRestoreFromTrash}
              onDeletePermanently={handleDeletePermanently}
              onEmptyTrash={handleEmptyTrash}
            />
          )}

          {route === 'pricing' && (
            <PricingPage
              user={user}
              onOpenSupport={() => openLegal('support')}
              onOpenPrivacy={() => openLegal('privacy')}
              onPlanChecked={(plan) => {
                const next = { ...user, plan };
                setUser(next);
              }}
              onToast={toast}
            />
          )}

          {route === 'profile' && (
            <ProfilePage
              user={user}
              emailVerified={emailVerified}
              onResendVerification={async () => {
                await resendVerificationEmail().catch(() => {});
                toast('info', 'Verification email sent');
              }}
              onSaveProfile={async (next) => {
                setUser(next);
              }}
              onToast={toast}
            />
          )}

          {route === 'settings' && (
            <SettingsPage
              user={user}
              theme={theme}
              palette={palette}
              projects={projects}
              dataDumps={dataDumps}
              onThemeChange={(m) => {
                setTheme(m);
                setUser({ ...user, themeMode: m });
              }}
              onPaletteChange={handlePaletteChange}
              onCurrencyChange={(currency) => {
                setUser({ ...user, defaultCurrency: currency });
                toast('info', `Default currency set to ${currency}`);
              }}
              onResetPreferences={handleResetPreferences}
              onOpenSupport={() => openLegal('support')}
              onOpenPrivacy={() => openLegal('privacy')}
              onOpenDeleteAccount={() => {
                setDeleteError(null);
                setDeleteOpen(true);
              }}
              onOpenProfile={() => setRoute('profile')}
              onToast={toast}
            />
          )}
            </motion.div>
          </AnimatePresence>
        </AppShell>
      )}

      {/* Global Modals & Toasts */}
      <LegalSupportModal
        open={legalOpen}
        tab={legalTab}
        onTabChange={setLegalTab}
        onClose={() => setLegalOpen(false)}
      />

      {user && (
        <DeleteAccountModal
          open={deleteOpen}
          email={user.email}
          loading={deleteLoading}
          error={deleteError}
          onConfirm={handleDeleteAccount}
          onClose={() => setDeleteOpen(false)}
        />
      )}

      <CookieConsentBanner
        visible={cookieBannerOpen}
        onAcceptAll={() => {
          setCookieConsent('accepted');
          setCookieBannerOpen(false);
        }}
        onEssentialOnly={() => {
          setCookieConsent('essential');
          setCookieBannerOpen(false);
        }}
        onOpenPrivacy={() => openLegal('privacy')}
      />

      <ToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />

      {/* Expandable aperture screen reveal on initial launch (no spinner / loading screen) */}
      <AnimatePresence>
        {introExpanding && (
          <motion.div
            key="intro-expand-screen"
            initial={{ opacity: 1 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.42, delay: 0.52, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-[110] bg-[#252422] flex items-center justify-center pointer-events-none overflow-hidden"
          >
            <motion.div
              initial={{
                width: '280px',
                height: '180px',
                borderRadius: '28px',
                opacity: 1,
              }}
              animate={{
                width: '100vw',
                height: '100dvh',
                borderRadius: '0px',
                opacity: 1,
              }}
              transition={{ duration: 0.68, delay: 0.08, ease: [0.76, 0, 0.24, 1] }}
              className="bg-[#FAF9F6] dark:bg-[#171614] flex items-center justify-center shadow-2xl overflow-hidden"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: [0, 1, 1, 0], scale: [0.9, 1, 1.04, 1.12] }}
                transition={{ duration: 0.72, times: [0, 0.25, 0.72, 1], ease: [0.22, 1, 0.36, 1] }}
                className="flex items-center gap-3 whitespace-nowrap"
              >
                <SheetCraftLogo size={30} className="text-[#252422] dark:text-[#F3F0EA]" />
                <span className="text-[22px] font-bold tracking-[-0.03em] text-[#252422] dark:text-[#F3F0EA]">
                  SheetCraft
                </span>
              </motion.div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Expandable screen aperture transition when entering workspace */}
      <AnimatePresence>
        {enteringWorkspace && (
          <motion.div
            key="workspace-entry"
            initial={{
              clipPath: 'inset(24% 26% 24% 26% round 28px)',
              opacity: 1,
            }}
            animate={{
              clipPath: 'inset(0% 0% 0% 0% round 0px)',
              opacity: 1,
            }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.56, ease: [0.76, 0, 0.24, 1] }}
            className="fixed inset-0 z-[100] bg-[#FAF9F6] dark:bg-[#171614] border border-[#E8E5DF] dark:border-[#33302B] flex items-center justify-center pointer-events-none"
          >
            <motion.div
              initial={{ scale: 0.88, opacity: 0 }}
              animate={{ scale: 1.08, opacity: [0, 1, 0] }}
              transition={{ duration: 0.62, times: [0, 0.45, 1], ease: [0.22, 1, 0.36, 1] }}
              className="flex items-center gap-3"
            >
              <OreSymbol size={34} />
              <span className="text-[26px] font-bold lowercase tracking-[-0.03em] text-[#252422] dark:text-[#F3F0EA]">
                ore
              </span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
