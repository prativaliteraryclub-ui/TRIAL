export type ColumnFormat = 'text' | 'currency' | 'number' | 'percent' | 'date';

export interface SheetColumn {
  key: string;
  header: string;
  width: number;
  format: ColumnFormat;
}

export interface CellStyle {
  bold?: boolean;
  italic?: boolean;
  align?: 'left' | 'center' | 'right';
  bgColor?: string;
  textColor?: string;
}

export interface Worksheet {
  name: string;
  columns: SheetColumn[];
  rows: string[][];
  cellStyles?: Record<string, CellStyle>;
}

export interface Workbook {
  title: string;
  filename: string;
  category: WorkbookCategory;
  summary: string;
  sheets: Worksheet[];
}

export type WorkbookCategory =
  | 'Finance'
  | 'Business'
  | 'Education'
  | 'Human Resources'
  | 'Events'
  | 'Personal Productivity';

export type PlanTier = 'free' | 'premium';
export type BillingCycle = 'monthly' | 'yearly';
export type ThemeMode = 'light' | 'dark';
export type DashboardPalette = 'sage' | 'pastel' | 'ocean' | 'mono';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  username?: string;
  profession?: string;
  referralSource?: string;
  bio?: string;
  organization?: string;
  location?: string;
  phone?: string;
  avatarDataUrl?: string;
  plan: PlanTier;
  billingCycle?: BillingCycle;
  onboardingComplete: boolean;
  setupDismissed?: boolean;
  themeMode?: ThemeMode;
  dashboardPalette?: DashboardPalette;
  defaultCurrency?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface WorkbookProject {
  id: string;
  ownerUid: string;
  title: string;
  filename: string;
  category: WorkbookCategory;
  summary: string;
  starred: boolean;
  sheetCount: number;
  rowCount: number;
  formulaCount: number;
  sheets: Worksheet[];
  createdAt: string;
  updatedAt: string;
  lastOpenedAt: string;
}

export interface DataDumpItem {
  id: string;
  ownerUid: string;
  title: string;
  sourceType: 'csv' | 'tsv' | 'json' | 'receipt' | 'text';
  rawContent: string;
  instruction?: string;
  status: 'saved' | 'analyzed';
  createdAt: string;
  updatedAt: string;
}

export interface UsernameEntry {
  handle: string;
  uid: string;
  displayName: string;
  displayNameLower: string;
  updatedAt?: string;
}

export interface SharedSpreadsheet {
  id: string;
  fromUid: string;
  fromName: string;
  fromUsername: string;
  toUid: string;
  toName: string;
  toUsername: string;
  title: string;
  filename: string;
  category: WorkbookCategory;
  note: string;
  status: 'pending' | 'accepted' | 'declined';
  sheets: Worksheet[];
  createdAt: string;
  updatedAt: string;
}

export interface StarterTemplate {
  id: string;
  title: string;
  category: WorkbookCategory;
  description: string;
  tags: string[];
  workbook: Workbook;
}

export type ActivityActionType =
  | 'ai_generated'
  | 'file_imported'
  | 'formula_generated'
  | 'data_cleaned'
  | 'exported'
  | 'shared'
  | 'created'
  | 'renamed'
  | 'duplicated'
  | 'deleted'
  | 'restored';

export interface ActivityLogEntry {
  id: string;
  type: ActivityActionType;
  title: string;
  detail: string;
  targetName?: string;
  timestamp: string;
}

export interface TrashedProject extends WorkbookProject {
  deletedAt: string;
}

export type AppRoute =
  | 'landing'
  | 'auth'
  | 'dashboard'
  | 'ai-maker'
  | 'generator'
  | 'datadump'
  | 'shared'
  | 'projects'
  | 'templates'
  | 'recent'
  | 'activity'
  | 'trash'
  | 'pricing'
  | 'profile'
  | 'settings';
