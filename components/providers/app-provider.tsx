'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  browserLocalPersistence,
  confirmPasswordReset,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import {
  auth,
  googleAuthProvider,
  validateFirestoreConnection,
} from '@/lib/firebase';
import {
  COOKIE_CONSENT_NAME,
  CookieConsentValue,
  SESSION_HINT_COOKIE,
  THEME_COOKIE_NAME,
  WORKSPACE_COOKIE_NAME,
  deleteClientCookie,
  getClientCookie,
  setClientCookie,
} from '@/lib/cookies';
import { mapFirebaseAuthError } from '@/lib/firestore-errors';
import {
  createAgentActionInDb,
  createAgentWidgetInDb,
  createApiKeyInDb,
  createKnowledgeUrlOrTextInDb,
  createLeadInDb,
  createVoiceAgentInDb,
  createWorkspaceInDb,
  deleteAgentActionInDb,
  deleteAgentIntegrationInDb,
  deleteAgentWidgetInDb,
  deleteApiKeyInDb,
  deleteConversationLogInDb,
  deleteKnowledgeSourceInDb,
  deleteLeadInDb,
  deletePublicWidgetFeedbackInDb,
  deleteVoiceAgentInDb,
  ensureUserOnboarding,
  inviteWorkspaceMemberInDb,
  removeWorkspaceMemberInDb,
  resolvePublicWidgetFeedbackInDb,
  saveOnboardingInDb,
  selectPlanInDb,
  subscribeUserWorkspaces,
  subscribePublicWidgetEscalations,
  subscribePublicWidgetFeedback,
  subscribePublicWidgetLeads,
  subscribePublicWidgetTurns,
  createProductInDb,
  deleteProductInDb,
  subscribeWorkspaceProducts,
  updateProductInDb,
  subscribeWorkspaceAgents,
  subscribeWorkspaceApiKeys,
  subscribeWorkspaceIntegrations,
  subscribeWorkspaceKnowledge,
  subscribeWorkspaceLeads,
  subscribeWorkspaceMembers,
  syncPublicWidgetDoc,
  syncPublicWidgetKnowledgeBundle,
  updateAgentActionInDb,
  updateAgentWidgetInDb,
  updateKnowledgeSourceInDb,
  updateLeadFieldsInDb,
  updateLeadStatusInDb,
  updateUserProfileInDb,
  updateVoiceAgentInDb,
  updateWorkspaceInDb,
  updateWorkspaceMemberRoleInDb,
  uploadKnowledgeDocumentInDb,
  uploadUserAvatarInDb,
  upsertAgentIntegrationInDb,
} from '@/lib/services/workspace-service';
import {
  ensureHostedProductImageCached,
  publishProductDataUrlToHostedHttps,
} from '@/lib/product-image-client';
import {
  ActionHeaderEntry,
  AgentAction,
  AgentActionType,
  AgentIntegration,
  AgentStatus,
  AgentWidget,
  ApiKeyItem,
  BillingCycle,
  CallRecord,
  EscalationSession,
  KnowledgeSource,
  Lead,
  LeadStatus,
  OnboardingData,
  PlanTier,
  Product,
  PublicWidgetFeedback,
  TeamMember,
  UserProfile,
  VoiceAgent,
  WidgetNamedExample,
  WidgetSchemaField,
  Workspace,
  WorkspaceRole,
} from '@/lib/types';

export type ThemeMode = 'light' | 'dark';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant?: 'default' | 'success' | 'error';
}

const THEME_STORAGE_KEY = 'cadence_theme_v1';
const ACTIVE_WS_STORAGE_KEY = 'cadence_active_ws_v1';

interface AppContextValue {
  authReady: boolean;
  isReady: boolean;
  isLoading: boolean;
  knowledgeReady: boolean;
  callsReady: boolean;
  feedbackReady: boolean;
  firebaseUser: User | null;
  isEmailVerified: boolean;
  backendError: string | null;
  theme: ThemeMode;
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
  user: UserProfile | null;
  activeRole: WorkspaceRole;
  workspaces: Workspace[];
  activeWorkspace: Workspace | null;
  setActiveWorkspaceId: (id: string) => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (
    fullName: string,
    email: string,
    password: string,
    workspaceName?: string
  ) => Promise<{ needsVerification: boolean }>;
  sendPasswordReset: (email: string) => Promise<void>;
  confirmPasswordResetCode: (oobCode: string, newPassword: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshAuthUser: () => Promise<boolean>;
  completeCodeVerification: () => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (updates: {
    fullName: string;
    email: string;
    roleTitle: string;
    avatarUrl?: string;
    avatarFile?: File | null;
  }) => Promise<void>;
  saveOnboardingProgress: (
    data: OnboardingData,
    completed: boolean
  ) => Promise<void>;
  selectPricingPlan: (input: {
    planName: PlanTier;
    billingCycle: BillingCycle;
    subscriptionStatus: 'active' | 'trialing';
    billingProvider: string;
    enterpriseContact?: { company?: string; notes?: string };
  }) => Promise<void>;
  createWorkspace: (name: string, industry: string) => Promise<void>;
  updateWorkspace: (
    id: string,
    updates: { name: string; industry: string; timezone: string }
  ) => Promise<void>;
  agents: VoiceAgent[];
  addAgent: (
    agent: Omit<
      VoiceAgent,
      | 'id'
      | 'workspaceId'
      | 'workspaceOwnerId'
      | 'memberUids'
      | 'createdBy'
      | 'callsCount'
      | 'avgDurationSec'
      | 'leadsCaptured'
      | 'updatedAt'
    >
  ) => Promise<string>;
  updateAgent: (id: string, updates: Partial<VoiceAgent>) => Promise<void>;
  deleteAgent: (id: string) => Promise<void>;
  toggleAgentStatus: (id: string, status: AgentStatus) => Promise<void>;
  knowledgeSources: KnowledgeSource[];
  addWebsiteOrTextKnowledge: (input: {
    agentId: string;
    sourceType: 'website' | 'text';
    sourceName: string;
    sourceUrl?: string;
    content?: string;
    processingStatus?: 'queued' | 'crawling' | 'processing' | 'ready' | 'failed';
  }) => Promise<string | undefined>;
  updateKnowledgeSource: (
    sourceId: string,
    updates: {
      sourceName?: string;
      sourceUrl?: string;
      syncFrequency?: string;
      fileSizeBytes?: number;
      content?: string;
      processingStatus?: 'queued' | 'crawling' | 'processing' | 'ready' | 'failed';
    }
  ) => Promise<void>;
  uploadKnowledgeFile: (
    agentId: string,
    file: File,
    options?: {
      sourceName?: string;
      sourceUrl?: string;
      content?: string;
      processingStatus?: 'queued' | 'crawling' | 'processing' | 'ready' | 'failed';
    }
  ) => Promise<string | undefined>;
  deleteKnowledgeSource: (source: KnowledgeSource) => Promise<void>;
  products: Product[];
  addProduct: (input: {
    name: string;
    sku?: string;
    price?: number;
    currency?: string;
    description?: string;
    imageUrl?: string;
    category?: string;
    inStock: boolean;
    agentId?: string;
  }) => Promise<Product>;
  updateProduct: (productId: string, updates: Partial<Product>) => Promise<void>;
  deleteProduct: (productId: string) => Promise<void>;
  importProducts: (
    items: Array<{
      name: string;
      sku?: string;
      price?: number;
      currency?: string;
      description?: string;
      imageUrl?: string;
      category?: string;
      inStock?: boolean;
      agentId?: string;
    }>
  ) => Promise<number>;
  syncPublicWidgets: () => Promise<void>;
  widgets: AgentWidget[];
  addWidget: (input: {
    agentId: string;
    name: string;
    description?: string;
    code: string;
    schemaFields: WidgetSchemaField[];
    defaultExample: Record<string, unknown>;
    namedExamples?: WidgetNamedExample[];
  }) => Promise<string>;
  updateWidget: (
    widgetId: string,
    updates: Partial<{
      name: string;
      description: string;
      code: string;
      schemaFields: WidgetSchemaField[];
      defaultExample: Record<string, unknown>;
      namedExamples: WidgetNamedExample[];
    }>
  ) => Promise<void>;
  deleteWidget: (widgetId: string) => Promise<void>;
  actions: AgentAction[];
  addAction: (input: {
    agentId: string;
    name: string;
    toolName?: string;
    description: string;
    actionType: AgentActionType;
    enabled: boolean;
    widgetId: string;
    apiUrl?: string;
    apiMethod?: 'GET' | 'POST';
    apiHeaders?: ActionHeaderEntry[];
    syncInputsWithWidget?: boolean;
    inputFields: WidgetSchemaField[];
  }) => Promise<string>;
  updateAction: (
    actionId: string,
    updates: Partial<{
      name: string;
      toolName: string;
      description: string;
      actionType: AgentActionType;
      enabled: boolean;
      widgetId: string;
      apiUrl: string;
      apiMethod: 'GET' | 'POST';
      apiHeaders: ActionHeaderEntry[];
      syncInputsWithWidget: boolean;
      inputFields: WidgetSchemaField[];
    }>
  ) => Promise<void>;
  deleteAction: (actionId: string) => Promise<void>;
  integrations: AgentIntegration[];
  upsertAgentIntegration: (input: {
    agentId: string;
    provider: string;
    status: 'connected' | 'disconnected';
    accountName?: string;
    accountEmail?: string;
    accountUri?: string;
    organizationUri?: string;
    schedulingUrl?: string;
    eventTypeUri?: string;
    eventTypeName?: string;
    eventTypeDuration?: number;
    webhookUri?: string;
    sealedToken?: string;
    configValue?: string;
  }) => Promise<string>;
  deleteAgentIntegration: (integrationId: string) => Promise<void>;
  calls: CallRecord[];
  deleteConversationLog: (sessionId: string) => Promise<void>;
  publicWidgetFeedback: PublicWidgetFeedback[];
  resolveWidgetFeedback: (
    feedbackId: string,
    status: 'resolved' | 'dismissed',
    linkedQnaId?: string
  ) => Promise<void>;
  deleteWidgetFeedback: (feedbackId: string) => Promise<void>;
  leads: Lead[];
  addLead: (input: {
    agentId: string;
    agentName: string;
    visitorName: string;
    visitorEmail: string;
    visitorPhone?: string;
    company?: string;
    inquirySummary?: string;
    sourcePageUrl?: string;
    sessionId?: string;
    status?: LeadStatus;
  }) => Promise<string | undefined>;
  updateLeadStatus: (leadId: string, status: LeadStatus) => Promise<void>;
  updateLead: (
    leadId: string,
    updates: { status?: LeadStatus; starred?: boolean; archived?: boolean }
  ) => Promise<void>;
  deleteLead: (leadId: string) => Promise<void>;
  teamMembers: TeamMember[];
  inviteTeamMember: (email: string, role: 'admin' | 'member') => Promise<void>;
  updateTeamMemberRole: (
    memberId: string,
    role: 'admin' | 'member'
  ) => Promise<void>;
  removeTeamMember: (memberId: string) => Promise<void>;
  apiKeys: ApiKeyItem[];
  createApiKey: (name: string) => Promise<{ id: string; rawPreview: string }>;
  deleteApiKey: (keyId: string) => Promise<void>;
  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  cookieConsent: CookieConsentValue | null;
  cookieBannerOpen: boolean;
  openCookieSettings: () => void;
  closeCookieBanner: () => void;
  acceptCookies: () => Promise<void>;
  declineCookies: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [loadedAgentsWorkspaceId, setLoadedAgentsWorkspaceId] = useState<string | null>(null);
  const [loadedKnowledgeWorkspaceId, setLoadedKnowledgeWorkspaceId] = useState<string | null>(null);
  const [loadedCallsWorkspaceId, setLoadedCallsWorkspaceId] = useState<string | null>(null);
  const [loadedFeedbackWorkspaceId, setLoadedFeedbackWorkspaceId] = useState<string | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isEmailVerified, setIsEmailVerified] = useState(false);
  const [backendError, setBackendError] = useState<string | null>(null);

  const [theme, setThemeState] = useState<ThemeMode>('light');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [activeWorkspaceId, setActiveWorkspaceIdState] = useState<string>('');
  const [rawAgents, setRawAgents] = useState<VoiceAgent[]>([]);
  const [knowledgeSources, setKnowledgeSources] = useState<KnowledgeSource[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [widgetCalls, setWidgetCalls] = useState<CallRecord[]>([]);
  const [widgetEscalations, setWidgetEscalations] = useState<EscalationSession[]>([]);
  const [publicWidgetFeedback, setPublicWidgetFeedback] = useState<PublicWidgetFeedback[]>([]);
  const [workspaceLeads, setWorkspaceLeads] = useState<Lead[]>([]);
  const [widgetLeads, setWidgetLeads] = useState<Lead[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [apiKeys, setApiKeys] = useState<ApiKeyItem[]>([]);
  const [integrations, setIntegrations] = useState<AgentIntegration[]>([]);
  const [widgets] = useState<AgentWidget[]>([]);
  const [actions] = useState<AgentAction[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [cookieConsent, setCookieConsent] = useState<CookieConsentValue | null>(null);
  const [cookieBannerOpen, setCookieBannerOpen] = useState(false);

  const pendingRegistrationMetaRef = useRef<{
    fullName?: string;
    workspaceName?: string;
  }>({});
  const cookieConsentRef = useRef<CookieConsentValue | null>(null);
  const productsRef = useRef<Product[]>([]);
  const syncedKnowledgeBundleKeyRef = useRef<Map<string, string>>(new Map());
  const syncedWidgetDocKeyRef = useRef<Map<string, string>>(new Map());
  const publishedProductImgRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    productsRef.current = products;
  }, [products]);

  const applyThemeClass = useCallback(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.remove('dark');
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        applyThemeClass();
        const cookieChoice = getClientCookie(COOKIE_CONSENT_NAME);
        const storedChoice = window.localStorage.getItem(COOKIE_CONSENT_NAME);
        const resolvedChoice =
          cookieChoice === 'accepted' || cookieChoice === 'declined'
            ? cookieChoice
            : storedChoice === 'accepted' || storedChoice === 'declined'
              ? storedChoice
              : null;

        cookieConsentRef.current = resolvedChoice;
        setCookieConsent(resolvedChoice);
        if (!resolvedChoice) {
          setCookieBannerOpen(true);
        }

        if (resolvedChoice !== 'declined') {
          window.localStorage.setItem(THEME_STORAGE_KEY, 'light');
          if (resolvedChoice === 'accepted') {
            setClientCookie(THEME_COOKIE_NAME, 'light');
          }
          const savedWs =
            getClientCookie(WORKSPACE_COOKIE_NAME) ||
            window.localStorage.getItem(ACTIVE_WS_STORAGE_KEY);
          if (savedWs) {
            setActiveWorkspaceIdState(savedWs);
          }
        }
      } catch {
        // Ignore storage errors
      }
      validateFirestoreConnection().then((ok) => {
        if (!ok) {
          setBackendError(
            'Unable to connect to the database. Check your network and Firebase configuration.'
          );
        }
      });
    });
  }, [applyThemeClass]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { ...toast, id }]);
      window.setTimeout(() => dismissToast(id), 4500);
    },
    [dismissToast]
  );

  const setTheme = useCallback(
    (_mode: ThemeMode) => {
      void _mode;
      setThemeState('light');
      applyThemeClass();
      if (cookieConsentRef.current === 'declined') return;
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, 'light');
        if (cookieConsentRef.current === 'accepted') {
          setClientCookie(THEME_COOKIE_NAME, 'light');
        }
      } catch {
        // Ignore
      }
    },
    [applyThemeClass]
  );

  const toggleTheme = useCallback(() => {
    setTheme('light');
  }, [setTheme]);

  useEffect(() => {
    let cancelled = false;
    let unsubscribe: (() => void) | null = null;
    let unsubWorkspaces: (() => void) | null = null;

    if (
      typeof window !== 'undefined' &&
      window.location.pathname.startsWith('/embed/widget')
    ) {
      queueMicrotask(() => {
        if (!cancelled) {
          setAuthReady(true);
          setIsReady(true);
        }
      });
      return () => {
        cancelled = true;
      };
    }

    (async () => {
      try {
        await setPersistence(auth, browserLocalPersistence);
      } catch {
        // Fallback to default persistence if storage restricted
      }
      try {
        await auth.authStateReady();
      } catch {
        // Ignore readiness errors
      }
      if (cancelled) return;

      unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
        if (cancelled) return;
        if (unsubWorkspaces) {
          unsubWorkspaces();
          unsubWorkspaces = null;
        }

        setFirebaseUser(fbUser);
        if (!fbUser) {
          deleteClientCookie(SESSION_HINT_COOKIE);
          fetch('/api/auth/session', { method: 'DELETE' }).catch(() => {});
          setIsEmailVerified(false);
          setUser(null);
          setWorkspaces([]);
          setRawAgents([]);
          setKnowledgeSources([]);
          setWidgetCalls([]);
          setWidgetEscalations([]);
          setPublicWidgetFeedback([]);
          setWorkspaceLeads([]);
          setWidgetLeads([]);
          setTeamMembers([]);
          setApiKeys([]);
          setIntegrations([]);
          setLoadedAgentsWorkspaceId(null);
          setIsReady(true);
          setAuthReady(true);
          return;
        }

        setClientCookie(SESSION_HINT_COOKIE, '1', 60 * 60 * 24 * 30);
        fbUser
          .getIdToken()
          .then((token) =>
            fetch('/api/auth/session', {
              method: 'POST',
              headers: { Authorization: `Bearer ${token}` },
            })
          )
          .catch(() => {});

        const codeVerifiedStored =
          typeof window !== 'undefined' &&
          window.localStorage.getItem(`cadence_verified_uid_${fbUser.uid}`) === '1';
        const verified = Boolean(fbUser.emailVerified || codeVerifiedStored);

        setIsEmailVerified(verified);
        setAuthReady(true);

        if (!verified) {
          setIsReady(true);
          return;
        }

        setIsReady(false);
        try {
          const { profile, defaultWorkspaceId } = await ensureUserOnboarding(
            fbUser,
            pendingRegistrationMetaRef.current.fullName,
            pendingRegistrationMetaRef.current.workspaceName
          );
          if (cancelled) return;
          pendingRegistrationMetaRef.current = {};
          setUser(profile);
          setBackendError(null);

          unsubWorkspaces = subscribeUserWorkspaces(fbUser.uid, (list) => {
            if (cancelled) return;
            setWorkspaces(list);
            setActiveWorkspaceIdState((current) => {
              if (current && list.some((w) => w.id === current)) return current;
              const nextId = list[0]?.id || defaultWorkspaceId;
              if (cookieConsentRef.current !== 'declined' && nextId) {
                try {
                  window.localStorage.setItem(ACTIVE_WS_STORAGE_KEY, nextId);
                  if (cookieConsentRef.current === 'accepted') {
                    setClientCookie(WORKSPACE_COOKIE_NAME, nextId);
                  }
                } catch {
                  // Ignore
                }
              }
              return nextId;
            });
            setIsReady(true);
          });
        } catch (err) {
          if (cancelled) return;
          setBackendError(
            err instanceof Error ? err.message : 'Failed to load user workspace.'
          );
          setIsReady(true);
        }
      });
    })();

    return () => {
      cancelled = true;
      if (unsubscribe) unsubscribe();
      if (unsubWorkspaces) unsubWorkspaces();
    };
  }, []);

  const activeWorkspace = useMemo(
    () => workspaces.find((w) => w.id === activeWorkspaceId) || workspaces[0] || null,
    [workspaces, activeWorkspaceId]
  );

  const setActiveWorkspaceId = useCallback((id: string) => {
    setActiveWorkspaceIdState(id);
    if (cookieConsentRef.current === 'declined') return;
    try {
      window.localStorage.setItem(ACTIVE_WS_STORAGE_KEY, id);
      if (cookieConsentRef.current === 'accepted') {
        setClientCookie(WORKSPACE_COOKIE_NAME, id);
      }
    } catch {
      // Ignore
    }
  }, []);

  const acceptCookies = useCallback(async () => {
    cookieConsentRef.current = 'accepted';
    setCookieConsent('accepted');
    setCookieBannerOpen(false);
    setClientCookie(COOKIE_CONSENT_NAME, 'accepted');
    setClientCookie(THEME_COOKIE_NAME, theme);
    if (activeWorkspaceId) {
      setClientCookie(WORKSPACE_COOKIE_NAME, activeWorkspaceId);
    }
    try {
      window.localStorage.setItem(COOKIE_CONSENT_NAME, 'accepted');
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
      if (activeWorkspaceId) {
        window.localStorage.setItem(ACTIVE_WS_STORAGE_KEY, activeWorkspaceId);
      }
    } catch {
      // Ignore
    }
    try {
      await fetch('/api/cookies/consent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ choice: 'accepted' }),
      });
    } catch {
      // Ignore network errors; client cookie already saved
    }
  }, [theme, activeWorkspaceId]);

  const declineCookies = useCallback(async () => {
    cookieConsentRef.current = 'declined';
    setCookieConsent('declined');
    setCookieBannerOpen(false);
    setClientCookie(COOKIE_CONSENT_NAME, 'declined');
    deleteClientCookie(THEME_COOKIE_NAME);
    deleteClientCookie(WORKSPACE_COOKIE_NAME);
    try {
      window.localStorage.setItem(COOKIE_CONSENT_NAME, 'declined');
      window.localStorage.removeItem(THEME_STORAGE_KEY);
      window.localStorage.removeItem(ACTIVE_WS_STORAGE_KEY);
    } catch {
      // Ignore
    }
    try {
      await fetch('/api/cookies/consent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ choice: 'declined' }),
      });
    } catch {
      // Ignore network errors
    }
  }, []);

  const openCookieSettings = useCallback(() => {
    setCookieBannerOpen(true);
  }, []);

  const closeCookieBanner = useCallback(() => {
    setCookieBannerOpen(false);
  }, []);

  useEffect(() => {
    if (!authReady || !firebaseUser || !isEmailVerified || !activeWorkspace) {
      return;
    }

    const wsId = activeWorkspace.id;
    const uid = firebaseUser.uid;
    const ownerId = activeWorkspace.ownerId;

    const unsubs = [
      subscribeWorkspaceAgents(wsId, uid, (list) => {
        setRawAgents(list);
        setLoadedAgentsWorkspaceId(wsId);
      }),
      subscribeWorkspaceKnowledge(wsId, uid, (items) => {
        setKnowledgeSources(items);
        setLoadedKnowledgeWorkspaceId(wsId);
      }),
      subscribeWorkspaceProducts(wsId, uid, (items) => {
        productsRef.current = items;
        setProducts(items);
      }),
      subscribePublicWidgetTurns(wsId, ownerId, uid, (items) => {
        setWidgetCalls(items);
        setLoadedCallsWorkspaceId(wsId);
      }),
      subscribePublicWidgetEscalations(wsId, ownerId, uid, setWidgetEscalations),
      subscribePublicWidgetFeedback(wsId, ownerId, uid, (items) => {
        setPublicWidgetFeedback(items);
        setLoadedFeedbackWorkspaceId(wsId);
      }),
      subscribeWorkspaceLeads(wsId, uid, setWorkspaceLeads),
      subscribePublicWidgetLeads(wsId, ownerId, uid, setWidgetLeads),
      subscribeWorkspaceMembers(wsId, uid, setTeamMembers),
      subscribeWorkspaceApiKeys(wsId, uid, setApiKeys),
      subscribeWorkspaceIntegrations(wsId, uid, setIntegrations),
    ];

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authReady, firebaseUser, isEmailVerified, activeWorkspace]);

  const syncedCalendlyKeysRef = useRef<Map<string, string>>(new Map());

  const computeBundleSyncKey = useCallback(
    (wsId: string, agentId: string, sources: KnowledgeSource[], prods: Product[]) => {
      const srcSig = sources
        .filter((s) => s.agentId === agentId && s.processingStatus === 'ready')
        .map((s) => `${s.id}:${s.sourceName}:${(s.content || '').length}:${s.updatedAt || ''}`)
        .join('|');
      const prodSig = prods
        .filter((p) => !p.agentId || p.agentId === 'all' || p.agentId === agentId)
        .map(
          (p) =>
            `${p.id}:${p.name}:${p.sku || ''}:${p.price ?? ''}:${p.currency || ''}:${p.inStock}:${p.category || ''}:${(p.imageUrl || '').slice(0, 120)}:${(p.description || '').length}:${p.updatedAt || ''}`
        )
        .join('|');
      return `${wsId}::${agentId}::${srcSig}::${prodSig}`;
    },
    []
  );

  useEffect(() => {
    if (!authReady || !firebaseUser || !isEmailVerified || !activeWorkspace || rawAgents.length === 0) {
      return;
    }
    const wsId = activeWorkspace.id;
    const ownerId = activeWorkspace.ownerId;
    rawAgents.forEach((agent) => {
      const docKey = `${wsId}:${ownerId}:${agent.id}:${agent.updatedAt || ''}:${agent.status}:${agent.name}:${agent.businessName}:${agent.welcomeMessage || ''}:${JSON.stringify(agent.widgetConfig || {})}`;
      if (syncedWidgetDocKeyRef.current.get(agent.id) !== docKey) {
        syncedWidgetDocKeyRef.current.set(agent.id, docKey);
        syncPublicWidgetDoc(agent.id, wsId, ownerId, agent).catch(() => {
          syncedWidgetDocKeyRef.current.delete(agent.id);
        });
      }
    });
  }, [authReady, firebaseUser, isEmailVerified, activeWorkspace, rawAgents]);

  useEffect(() => {
    if (!authReady || !firebaseUser || !isEmailVerified || !activeWorkspace || rawAgents.length === 0) {
      return;
    }
    const wsId = activeWorkspace.id;
    rawAgents.forEach((agent) => {
      const bundleKey = computeBundleSyncKey(wsId, agent.id, knowledgeSources, products);
      if (syncedKnowledgeBundleKeyRef.current.get(agent.id) !== bundleKey) {
        syncedKnowledgeBundleKeyRef.current.set(agent.id, bundleKey);
        syncPublicWidgetKnowledgeBundle(wsId, agent.id, knowledgeSources, products).catch(() => {
          syncedKnowledgeBundleKeyRef.current.delete(agent.id);
        });
      }
    });
  }, [
    authReady,
    firebaseUser,
    isEmailVerified,
    activeWorkspace,
    rawAgents,
    knowledgeSources,
    products,
    computeBundleSyncKey,
  ]);

  useEffect(() => {
    if (!authReady || !firebaseUser || !isEmailVerified || !activeWorkspace || products.length === 0) {
      return;
    }
    const wsId = activeWorkspace.id;
    let cancelled = false;

    (async () => {
      let updatedAny = false;
      let nextProducts = [...productsRef.current];

      for (const prod of products) {
        if (cancelled) return;
        const img = (prod.imageUrl || '').trim();
        if (!img) continue;

        if (img.startsWith('data:image/')) {
          const attemptKey = `pub:${wsId}:${prod.id}:${img.length}:${img.slice(-24)}`;
          if (publishedProductImgRef.current.has(attemptKey)) continue;
          publishedProductImgRef.current.add(attemptKey);

          const hostedUrl = await publishProductDataUrlToHostedHttps(img, wsId);
          if (hostedUrl && !cancelled) {
            await updateProductInDb(wsId, prod.id, { imageUrl: hostedUrl }).catch(() => {});
            nextProducts = nextProducts.map((p) =>
              p.id === prod.id ? { ...p, imageUrl: hostedUrl } : p
            );
            updatedAny = true;
          }
        } else if (img.includes('/api/products/image/pimg_')) {
          const cacheKey = `warm:${wsId}:${img}`;
          if (publishedProductImgRef.current.has(cacheKey)) continue;
          publishedProductImgRef.current.add(cacheKey);
          void ensureHostedProductImageCached(wsId, img);
        }
      }

      if (updatedAny && !cancelled) {
        productsRef.current = nextProducts;
        setProducts(nextProducts);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authReady, firebaseUser, isEmailVerified, activeWorkspace, products]);

  useEffect(() => {
    if (!authReady || !firebaseUser || !isEmailVerified || integrations.length === 0) {
      return;
    }
    const connectedCalendly = integrations.filter(
      (item) =>
        item.provider === 'calendly' &&
        item.status === 'connected' &&
        Boolean(item.sealedToken)
    );
    if (connectedCalendly.length === 0) return;

    let cancelled = false;
    (async () => {
      const idToken = await firebaseUser.getIdToken().catch(() => '');
      if (!idToken || cancelled) return;

      for (const item of connectedCalendly) {
        const fingerprint = `${item.sealedToken || ''}|${item.eventTypeUri || ''}|${item.schedulingUrl || ''}|${item.eventTypeName || ''}|${item.eventTypeDuration || 30}`;
        if (syncedCalendlyKeysRef.current.get(item.agentId) === fingerprint) {
          continue;
        }
        try {
          const res = await fetch('/api/integrations/calendly/register-agent', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${idToken}`,
            },
            body: JSON.stringify({
              agentId: item.agentId,
              sealedToken: item.sealedToken,
              eventTypeUri: item.eventTypeUri || '',
              eventTypeName: item.eventTypeName || '',
              eventTypeDuration: item.eventTypeDuration || 30,
              schedulingUrl: item.schedulingUrl || item.configValue || '',
            }),
          });
          if (res.ok) {
            syncedCalendlyKeysRef.current.set(item.agentId, fingerprint);
          }
        } catch {
          // Best-effort background sync
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authReady, firebaseUser, isEmailVerified, integrations]);

  const calls = useMemo(() => {
    const bySession = new Map<string, CallRecord>();
    widgetCalls.forEach((c) => {
      bySession.set(c.id, c);
    });
    widgetEscalations.forEach((esc) => {
      const existing = bySession.get(esc.sessionId);
      const formattedLines = esc.messages
        .map((m) =>
          m.sender === 'visitor'
            ? `Visitor: ${m.text}`
            : m.sender === 'system'
              ? `[System]: ${m.text}`
              : `${m.senderName || esc.agentName}: ${m.text}`
        )
        .join('\n\n');
      const isMetaOnly =
        esc.escalationTrigger === 'Conversation metadata' && esc.status !== 'open';
      bySession.set(esc.sessionId, {
        id: esc.sessionId,
        workspaceId: esc.workspaceId,
        agentId: esc.agentId,
        agentName: existing?.agentName || esc.agentName,
        sourceDomain: existing?.sourceDomain || esc.hostDomain || 'Website Widget',
        callerName:
          esc.conversationMeta?.title ||
          (existing?.callerName && !existing.callerName.startsWith('Web Visitor')
            ? existing.callerName
            : 'Anonymous'),
        durationSeconds: Math.max(
          existing?.durationSeconds || 20,
          esc.messages.length * 25
        ),
        callStatus: existing?.callStatus || 'completed',
        timestamp: esc.timestamp || existing?.timestamp || 'Just now',
        createdAtMs: Math.max(existing?.createdAtMs || 0, esc.updatedAtMs),
        transcript: formattedLines || existing?.transcript || esc.lastMessage,
        isEscalated: !isMetaOnly,
        escalationStatus: esc.status,
        unreadByAgent: esc.unreadByAgent,
        escalationTrigger: esc.escalationTrigger,
        humanMessages: esc.messages,
        conversationMeta: esc.conversationMeta,
      });
    });
    return Array.from(bySession.values()).sort(
      (a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0)
    );
  }, [widgetCalls, widgetEscalations]);

  const leads = useMemo(() => {
    return [...widgetLeads, ...workspaceLeads];
  }, [widgetLeads, workspaceLeads]);

  const agents = useMemo(() => {
    return rawAgents.map((agent) => {
      const agentCalls = calls.filter((c) => c.agentId === agent.id);
      const agentLeads = leads.filter((l) => l.agentId === agent.id);
      const callsCount = agentCalls.length;
      const totalDuration = agentCalls.reduce((sum, c) => sum + c.durationSeconds, 0);
      const avgDurationSec = callsCount > 0 ? Math.round(totalDuration / callsCount) : 0;
      const leadsCaptured =
        agentLeads.length +
        agentCalls.filter((c) => c.callStatus === 'lead_captured').length;
      return {
        ...agent,
        callsCount,
        avgDurationSec,
        leadsCaptured,
      };
    });
  }, [rawAgents, calls, leads]);

  const activeRole: WorkspaceRole = useMemo(() => {
    if (!firebaseUser || !activeWorkspace) return 'member';
    if (activeWorkspace.ownerId === firebaseUser.uid) return 'owner';
    const member = teamMembers.find((m) => m.userId === firebaseUser.uid);
    return member?.role || 'member';
  }, [firebaseUser, activeWorkspace, teamMembers]);

  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (error) {
      throw new Error(mapFirebaseAuthError(error));
    }
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (error) {
      throw new Error(mapFirebaseAuthError(error));
    }
  }, []);

  const registerWithEmail = useCallback(
    async (
      fullName: string,
      email: string,
      password: string,
      workspaceName?: string
    ) => {
      try {
        pendingRegistrationMetaRef.current = {
          fullName: fullName.trim(),
          workspaceName: workspaceName?.trim(),
        };
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (fullName.trim()) {
          await updateProfile(cred.user, { displayName: fullName.trim() });
        }
        return { needsVerification: !cred.user.emailVerified };
      } catch (error) {
        pendingRegistrationMetaRef.current = {};
        throw new Error(mapFirebaseAuthError(error));
      }
    },
    []
  );

  const sendPasswordReset = useCallback(async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (error) {
      throw new Error(mapFirebaseAuthError(error));
    }
  }, []);

  const confirmPasswordResetCode = useCallback(
    async (oobCode: string, newPassword: string) => {
      try {
        await confirmPasswordReset(auth, oobCode, newPassword);
      } catch (error) {
        throw new Error(mapFirebaseAuthError(error));
      }
    },
    []
  );

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) throw new Error('No active user session.');
    try {
      await sendEmailVerification(auth.currentUser);
    } catch (error) {
      throw new Error(mapFirebaseAuthError(error));
    }
  }, []);

  const refreshAuthUser = useCallback(async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    await auth.currentUser.getIdToken(true);
    const codeVerifiedStored =
      typeof window !== 'undefined' &&
      window.localStorage.getItem(`cadence_verified_uid_${auth.currentUser.uid}`) === '1';
    const verified = Boolean(auth.currentUser.emailVerified || codeVerifiedStored);
    setIsEmailVerified(verified);
    if (verified) {
      const { profile, defaultWorkspaceId } = await ensureUserOnboarding(
        auth.currentUser
      );
      setUser(profile);
      setActiveWorkspaceIdState((curr) => curr || defaultWorkspaceId);
    }
    return verified;
  }, []);

  const completeCodeVerification = useCallback(async () => {
    const fbUser = auth.currentUser;
    if (!fbUser) throw new Error('No active user session.');
    try {
      window.localStorage.setItem(`cadence_verified_uid_${fbUser.uid}`, '1');
    } catch {
      // Ignore storage errors
    }
    setIsEmailVerified(true);
    setIsReady(false);
    try {
      const { profile, defaultWorkspaceId } = await ensureUserOnboarding(
        fbUser,
        pendingRegistrationMetaRef.current.fullName,
        pendingRegistrationMetaRef.current.workspaceName
      );
      pendingRegistrationMetaRef.current = {};
      setUser(profile);
      setBackendError(null);
      subscribeUserWorkspaces(fbUser.uid, (list) => {
        setWorkspaces(list);
        setActiveWorkspaceIdState((current) => {
          if (current && list.some((w) => w.id === current)) return current;
          return list[0]?.id || defaultWorkspaceId;
        });
        setIsReady(true);
      });
    } catch (err) {
      setBackendError(
        err instanceof Error ? err.message : 'Failed to initialize workspace.'
      );
      setIsReady(true);
    }
  }, []);

  const logout = useCallback(async () => {
    deleteClientCookie(SESSION_HINT_COOKIE);
    deleteClientCookie(WORKSPACE_COOKIE_NAME);
    try {
      await fetch('/api/auth/session', { method: 'DELETE' });
    } catch {
      // Ignore network errors
    }
    await signOut(auth);
    try {
      window.localStorage.removeItem(ACTIVE_WS_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const updateUser = useCallback(
    async (updates: {
      fullName: string;
      email: string;
      roleTitle: string;
      avatarUrl?: string;
      avatarFile?: File | null;
    }) => {
      if (!firebaseUser) throw new Error('Authentication required.');
      let nextAvatarUrl = updates.avatarUrl;
      if (updates.avatarFile) {
        nextAvatarUrl = await uploadUserAvatarInDb(
          firebaseUser.uid,
          updates.avatarFile
        );
      }

      await updateUserProfileInDb(firebaseUser.uid, {
        fullName: updates.fullName,
        email: updates.email,
        roleTitle: updates.roleTitle,
        avatarUrl: nextAvatarUrl,
      });

      const authUpdates: { displayName?: string; photoURL?: string } = {};
      if (updates.fullName.trim()) {
        authUpdates.displayName = updates.fullName.trim();
      }
      if (nextAvatarUrl) {
        authUpdates.photoURL = nextAvatarUrl;
      }
      if (Object.keys(authUpdates).length > 0) {
        await updateProfile(firebaseUser, authUpdates);
      }

      setUser((prev) =>
        prev
          ? {
              ...prev,
              fullName: updates.fullName.trim(),
              email: updates.email.trim(),
              roleTitle: updates.roleTitle.trim(),
              avatarUrl: nextAvatarUrl ?? prev.avatarUrl,
              initials: updates.fullName
                .trim()
                .split(/\s+/)
                .slice(0, 2)
                .map((p) => p[0]?.toUpperCase() || '')
                .join(''),
            }
          : prev
      );
    },
    [firebaseUser]
  );

  const saveOnboardingProgress = useCallback(
    async (data: OnboardingData, completed: boolean) => {
      if (!firebaseUser) throw new Error('Authentication required.');
      const cleanData = await saveOnboardingInDb(firebaseUser.uid, data, completed);
      setUser((prev) =>
        prev
          ? {
              ...prev,
              onboardingData: cleanData,
              onboardingCompleted: completed,
            }
          : prev
      );
    },
    [firebaseUser]
  );

  const selectPricingPlan = useCallback(
    async (input: {
      planName: PlanTier;
      billingCycle: BillingCycle;
      subscriptionStatus: 'active' | 'trialing';
      billingProvider: string;
      enterpriseContact?: { company?: string; notes?: string };
    }) => {
      if (!firebaseUser) throw new Error('Authentication required.');
      await selectPlanInDb(firebaseUser.uid, activeWorkspace, input);
      setUser((prev) =>
        prev
          ? {
              ...prev,
              planSelected: true,
              selectedPlan: input.planName,
              billingCycle: input.billingCycle,
            }
          : prev
      );
    },
    [firebaseUser, activeWorkspace]
  );

  const createWorkspace = useCallback(
    async (name: string, industry: string) => {
      if (!firebaseUser || !user) throw new Error('Authentication required.');
      const wsId = await createWorkspaceInDb(
        firebaseUser.uid,
        user.fullName,
        user.email,
        name,
        industry
      );
      setActiveWorkspaceId(wsId);
      pushToast({
        title: 'Workspace created',
        description: `Switched to ${name.trim()}`,
        variant: 'success',
      });
    },
    [firebaseUser, user, setActiveWorkspaceId, pushToast]
  );

  const updateWorkspace = useCallback(
    async (
      id: string,
      updates: { name: string; industry: string; timezone: string }
    ) => {
      if (!firebaseUser) throw new Error('Authentication required.');
      await updateWorkspaceInDb(firebaseUser.uid, id, updates);
    },
    [firebaseUser]
  );

  const addAgent = useCallback(
    async (
      input: Omit<
        VoiceAgent,
        | 'id'
        | 'workspaceId'
        | 'workspaceOwnerId'
        | 'memberUids'
        | 'createdBy'
        | 'callsCount'
        | 'avgDurationSec'
        | 'leadsCaptured'
        | 'updatedAt'
      >
    ): Promise<string> => {
      if (!firebaseUser || !activeWorkspace) throw new Error('Workspace not ready.');
      return await createVoiceAgentInDb(activeWorkspace, firebaseUser.uid, input);
    },
    [firebaseUser, activeWorkspace]
  );

  const updateAgent = useCallback(
    async (id: string, updates: Partial<VoiceAgent>) => {
      if (!activeWorkspace) throw new Error('Workspace not ready.');
      await updateVoiceAgentInDb(activeWorkspace.id, id, updates);
    },
    [activeWorkspace]
  );

  const deleteAgent = useCallback(
    async (id: string) => {
      if (!activeWorkspace) throw new Error('Workspace not ready.');
      await deleteVoiceAgentInDb(activeWorkspace.id, id);
    },
    [activeWorkspace]
  );

  const toggleAgentStatus = useCallback(
    async (id: string, status: AgentStatus) => {
      if (!activeWorkspace) throw new Error('Workspace not ready.');
      await updateVoiceAgentInDb(activeWorkspace.id, id, { status });
    },
    [activeWorkspace]
  );

  const addWebsiteOrTextKnowledge = useCallback(
    async (input: {
      agentId: string;
      sourceType: 'website' | 'text';
      sourceName: string;
      sourceUrl?: string;
      content?: string;
      processingStatus?: 'queued' | 'crawling' | 'processing' | 'ready' | 'failed';
    }): Promise<string | undefined> => {
      if (!firebaseUser || !activeWorkspace) throw new Error('Workspace not ready.');
      return await createKnowledgeUrlOrTextInDb(activeWorkspace, firebaseUser.uid, input);
    },
    [firebaseUser, activeWorkspace]
  );

  const uploadKnowledgeFile = useCallback(
    async (
      agentId: string,
      file: File,
      options?: {
        sourceName?: string;
        sourceUrl?: string;
        content?: string;
        processingStatus?: 'queued' | 'crawling' | 'processing' | 'ready' | 'failed';
      }
    ): Promise<string | undefined> => {
      if (!firebaseUser || !activeWorkspace) throw new Error('Workspace not ready.');
      return await uploadKnowledgeDocumentInDb(
        activeWorkspace,
        firebaseUser.uid,
        agentId,
        file,
        options
      );
    },
    [firebaseUser, activeWorkspace]
  );

  const updateKnowledgeSource = useCallback(
    async (
      sourceId: string,
      updates: {
        sourceName?: string;
        sourceUrl?: string;
        syncFrequency?: string;
        fileSizeBytes?: number;
        content?: string;
        processingStatus?: 'queued' | 'crawling' | 'processing' | 'ready' | 'failed';
      }
    ) => {
      if (!activeWorkspace) throw new Error('Workspace not ready.');
      await updateKnowledgeSourceInDb(activeWorkspace.id, sourceId, updates);
    },
    [activeWorkspace]
  );

  const deleteKnowledgeSource = useCallback(
    async (source: KnowledgeSource) => {
      if (!activeWorkspace) throw new Error('Workspace not ready.');
      await deleteKnowledgeSourceInDb(activeWorkspace.id, source);
    },
    [activeWorkspace]
  );

  const syncAffectedAgentBundles = useCallback(
    async (wsId: string, nextProducts: Product[], scopedAgentId?: string) => {
      const targetAgents = rawAgents.filter(
        (agent) => !scopedAgentId || scopedAgentId === 'all' || scopedAgentId === agent.id
      );
      await Promise.all(
        targetAgents.map(async (agent) => {
          const bundleKey = computeBundleSyncKey(
            wsId,
            agent.id,
            knowledgeSources,
            nextProducts
          );
          syncedKnowledgeBundleKeyRef.current.set(agent.id, bundleKey);
          await syncPublicWidgetKnowledgeBundle(
            wsId,
            agent.id,
            knowledgeSources,
            nextProducts
          ).catch(() => {
            syncedKnowledgeBundleKeyRef.current.delete(agent.id);
          });
        })
      );
    },
    [rawAgents, knowledgeSources, computeBundleSyncKey]
  );

  const addProduct = useCallback(
    async (input: {
      name: string;
      sku?: string;
      price?: number;
      currency?: string;
      description?: string;
      imageUrl?: string;
      category?: string;
      inStock: boolean;
      agentId?: string;
    }): Promise<Product> => {
      if (!firebaseUser || !activeWorkspace) throw new Error('Workspace not ready.');
      let resolvedImageUrl = input.imageUrl?.trim() || '';
      if (resolvedImageUrl.startsWith('data:image/')) {
        const hosted = await publishProductDataUrlToHostedHttps(
          resolvedImageUrl,
          activeWorkspace.id
        );
        if (hosted) resolvedImageUrl = hosted;
      }
      const res = await createProductInDb(
        activeWorkspace.id,
        activeWorkspace.ownerId,
        firebaseUser.uid,
        input.agentId || 'all',
        { ...input, imageUrl: resolvedImageUrl }
      );
      const nextProducts = [res, ...productsRef.current.filter((p) => p.id !== res.id)];
      productsRef.current = nextProducts;
      setProducts(nextProducts);
      await syncAffectedAgentBundles(activeWorkspace.id, nextProducts, res.agentId);
      return res;
    },
    [firebaseUser, activeWorkspace, syncAffectedAgentBundles]
  );

  const updateProduct = useCallback(
    async (productId: string, updates: Partial<Product>) => {
      if (!activeWorkspace) throw new Error('Workspace not ready.');
      const nextUpdates = { ...updates };
      if (
        typeof nextUpdates.imageUrl === 'string' &&
        nextUpdates.imageUrl.trim().startsWith('data:image/')
      ) {
        const hosted = await publishProductDataUrlToHostedHttps(
          nextUpdates.imageUrl.trim(),
          activeWorkspace.id
        );
        if (hosted) nextUpdates.imageUrl = hosted;
      }
      await updateProductInDb(activeWorkspace.id, productId, nextUpdates);
      const existing = productsRef.current.find((p) => p.id === productId);
      const nextProducts = productsRef.current.map((p) =>
        p.id === productId ? { ...p, ...nextUpdates } : p
      );
      productsRef.current = nextProducts;
      setProducts(nextProducts);
      await syncAffectedAgentBundles(
        activeWorkspace.id,
        nextProducts,
        nextUpdates.agentId || existing?.agentId
      );
    },
    [activeWorkspace, syncAffectedAgentBundles]
  );

  const deleteProduct = useCallback(
    async (productId: string) => {
      if (!activeWorkspace) throw new Error('Workspace not ready.');
      const existing = productsRef.current.find((p) => p.id === productId);
      await deleteProductInDb(activeWorkspace.id, productId);
      const nextProducts = productsRef.current.filter((p) => p.id !== productId);
      productsRef.current = nextProducts;
      setProducts(nextProducts);
      await syncAffectedAgentBundles(
        activeWorkspace.id,
        nextProducts,
        existing?.agentId
      );
    },
    [activeWorkspace, syncAffectedAgentBundles]
  );

  const importProducts = useCallback(
    async (
      items: Array<{
        name: string;
        sku?: string;
        price?: number;
        currency?: string;
        description?: string;
        imageUrl?: string;
        category?: string;
        inStock?: boolean;
        agentId?: string;
      }>
    ): Promise<number> => {
      if (!firebaseUser || !activeWorkspace) throw new Error('Workspace not ready.');
      let count = 0;
      let nextProducts = [...productsRef.current];
      for (const item of items) {
        if (!item.name?.trim()) continue;
        const created = await createProductInDb(
          activeWorkspace.id,
          activeWorkspace.ownerId,
          firebaseUser.uid,
          item.agentId || 'all',
          {
            name: item.name.trim(),
            sku: item.sku,
            price: typeof item.price === 'number' ? item.price : 0,
            currency: item.currency || 'USD',
            description: item.description,
            imageUrl: item.imageUrl,
            category: item.category || 'General',
            inStock: item.inStock !== false,
          }
        );
        nextProducts = [created, ...nextProducts.filter((p) => p.id !== created.id)];
        count++;
      }
      if (count > 0) {
        productsRef.current = nextProducts;
        setProducts(nextProducts);
        await syncAffectedAgentBundles(activeWorkspace.id, nextProducts);
      }
      return count;
    },
    [firebaseUser, activeWorkspace, syncAffectedAgentBundles]
  );

  const syncPublicWidgets = useCallback(async () => {
    if (!activeWorkspace) return;
    await Promise.all(
      rawAgents.map(async (agent) => {
        await syncPublicWidgetDoc(
          agent.id,
          activeWorkspace.id,
          activeWorkspace.ownerId,
          agent
        );
        await syncPublicWidgetKnowledgeBundle(
          activeWorkspace.id,
          agent.id,
          knowledgeSources,
          productsRef.current
        );
      })
    );
  }, [activeWorkspace, rawAgents, knowledgeSources]);

  const addWidget = useCallback(
    async (input: {
      agentId: string;
      name: string;
      description?: string;
      code: string;
      schemaFields: WidgetSchemaField[];
      defaultExample: Record<string, unknown>;
      namedExamples?: WidgetNamedExample[];
    }): Promise<string> => {
      if (!firebaseUser || !activeWorkspace) throw new Error('Workspace not ready.');
      return await createAgentWidgetInDb(activeWorkspace, firebaseUser.uid, input);
    },
    [firebaseUser, activeWorkspace]
  );

  const updateWidget = useCallback(
    async (
      widgetId: string,
      updates: Partial<{
        name: string;
        description: string;
        code: string;
        schemaFields: WidgetSchemaField[];
        defaultExample: Record<string, unknown>;
        namedExamples: WidgetNamedExample[];
      }>
    ) => {
      if (!activeWorkspace) throw new Error('Workspace not ready.');
      await updateAgentWidgetInDb(activeWorkspace.id, widgetId, updates);
    },
    [activeWorkspace]
  );

  const deleteWidget = useCallback(
    async (widgetId: string) => {
      if (!activeWorkspace) throw new Error('Workspace not ready.');
      await deleteAgentWidgetInDb(activeWorkspace.id, widgetId);
    },
    [activeWorkspace]
  );

  const addAction = useCallback(
    async (input: {
      agentId: string;
      name: string;
      toolName?: string;
      description: string;
      actionType: AgentActionType;
      enabled: boolean;
      widgetId: string;
      apiUrl?: string;
      apiMethod?: 'GET' | 'POST';
      apiHeaders?: ActionHeaderEntry[];
      syncInputsWithWidget?: boolean;
      inputFields: WidgetSchemaField[];
    }): Promise<string> => {
      if (!firebaseUser || !activeWorkspace) throw new Error('Workspace not ready.');
      return await createAgentActionInDb(activeWorkspace, firebaseUser.uid, input);
    },
    [firebaseUser, activeWorkspace]
  );

  const updateAction = useCallback(
    async (
      actionId: string,
      updates: Partial<{
        name: string;
        toolName: string;
        description: string;
        actionType: AgentActionType;
        enabled: boolean;
        widgetId: string;
        apiUrl: string;
        apiMethod: 'GET' | 'POST';
        apiHeaders: ActionHeaderEntry[];
        syncInputsWithWidget: boolean;
        inputFields: WidgetSchemaField[];
      }>
    ) => {
      if (!activeWorkspace) throw new Error('Workspace not ready.');
      await updateAgentActionInDb(activeWorkspace.id, actionId, updates);
    },
    [activeWorkspace]
  );

  const deleteAction = useCallback(
    async (actionId: string) => {
      if (!activeWorkspace) throw new Error('Workspace not ready.');
      await deleteAgentActionInDb(activeWorkspace.id, actionId);
    },
    [activeWorkspace]
  );

  const upsertAgentIntegration = useCallback(
    async (input: {
      agentId: string;
      provider: string;
      status: 'connected' | 'disconnected';
      accountName?: string;
      accountEmail?: string;
      accountUri?: string;
      organizationUri?: string;
      schedulingUrl?: string;
      eventTypeUri?: string;
      eventTypeName?: string;
      eventTypeDuration?: number;
      webhookUri?: string;
      sealedToken?: string;
      configValue?: string;
    }) => {
      if (!firebaseUser || !activeWorkspace) throw new Error('Workspace not ready.');
      const saved = await upsertAgentIntegrationInDb(
        activeWorkspace,
        firebaseUser.uid,
        input
      );
      setIntegrations((prev) => [
        ...prev.filter((item) => item.id !== saved.id),
        saved,
      ]);
      return saved.id;
    },
    [firebaseUser, activeWorkspace]
  );

  const deleteAgentIntegration = useCallback(
    async (integrationId: string) => {
      if (!activeWorkspace) throw new Error('Workspace not ready.');
      const target = integrations.find((item) => item.id === integrationId);
      await deleteAgentIntegrationInDb(activeWorkspace.id, integrationId);
      setIntegrations((prev) => prev.filter((item) => item.id !== integrationId));
      if (target?.provider === 'calendly' && firebaseUser) {
        syncedCalendlyKeysRef.current.delete(target.agentId);
        try {
          const idToken = await firebaseUser.getIdToken();
          if (idToken) {
            await fetch('/api/integrations/calendly/register-agent', {
              method: 'DELETE',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${idToken}`,
              },
              body: JSON.stringify({ agentId: target.agentId }),
            });
          }
        } catch {
          // Best-effort server cleanup
        }
      }
    },
    [activeWorkspace, integrations, firebaseUser]
  );

  const inviteTeamMember = useCallback(
    async (email: string, role: 'admin' | 'member') => {
      if (!activeWorkspace) throw new Error('Workspace not ready.');
      await inviteWorkspaceMemberInDb(activeWorkspace, email, role);
      try {
        const token = await firebaseUser?.getIdToken();
        if (token) {
          await fetch('/api/workspace/invite-email', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              recipientEmail: email.trim(),
              workspaceName: activeWorkspace.name,
              inviterName: user?.fullName || firebaseUser?.displayName || user?.email || 'Teammate',
              role,
            }),
          });
        }
      } catch {
        // Invite record already saved in Firestore; email delivery is best-effort
      }
    },
    [activeWorkspace, firebaseUser, user]
  );

  const updateTeamMemberRole = useCallback(
    async (memberId: string, role: 'admin' | 'member') => {
      if (!activeWorkspace) throw new Error('Workspace not ready.');
      await updateWorkspaceMemberRoleInDb(activeWorkspace.id, memberId, role);
    },
    [activeWorkspace]
  );

  const removeTeamMember = useCallback(
    async (memberId: string) => {
      if (!activeWorkspace) throw new Error('Workspace not ready.');
      await removeWorkspaceMemberInDb(activeWorkspace.id, memberId);
    },
    [activeWorkspace]
  );

  const createApiKey = useCallback(
    async (name: string) => {
      if (!firebaseUser || !activeWorkspace) throw new Error('Workspace not ready.');
      return await createApiKeyInDb(activeWorkspace, firebaseUser.uid, name);
    },
    [firebaseUser, activeWorkspace]
  );

  const deleteApiKey = useCallback(
    async (keyId: string) => {
      if (!activeWorkspace) throw new Error('Workspace not ready.');
      await deleteApiKeyInDb(activeWorkspace.id, keyId);
    },
    [activeWorkspace]
  );

  const addLead = useCallback(
    async (input: {
      agentId: string;
      agentName: string;
      visitorName: string;
      visitorEmail: string;
      visitorPhone?: string;
      company?: string;
      inquirySummary?: string;
      sourcePageUrl?: string;
      sessionId?: string;
      status?: LeadStatus;
    }) => {
      if (!activeWorkspace) throw new Error('Workspace not ready.');
      return await createLeadInDb(activeWorkspace, input);
    },
    [activeWorkspace]
  );

  const updateLeadStatus = useCallback(
    async (leadId: string, status: LeadStatus) => {
      if (!activeWorkspace) throw new Error('Workspace not ready.');
      const target = leads.find((l) => l.id === leadId);
      await updateLeadStatusInDb(
        activeWorkspace.id,
        leadId,
        status,
        target?.storageCollection || 'workspace'
      );
    },
    [activeWorkspace, leads]
  );

  const updateLead = useCallback(
    async (
      leadId: string,
      updates: { status?: LeadStatus; starred?: boolean; archived?: boolean }
    ) => {
      if (!activeWorkspace) throw new Error('Workspace not ready.');
      const target = leads.find((l) => l.id === leadId);
      await updateLeadFieldsInDb(
        activeWorkspace.id,
        leadId,
        updates,
        target?.storageCollection || 'workspace'
      );
    },
    [activeWorkspace, leads]
  );

  const deleteLead = useCallback(
    async (leadId: string) => {
      if (!activeWorkspace) throw new Error('Workspace not ready.');
      const target = leads.find((l) => l.id === leadId);
      await deleteLeadInDb(
        activeWorkspace.id,
        leadId,
        target?.storageCollection || 'workspace'
      );
    },
    [activeWorkspace, leads]
  );

  const deleteConversationLog = useCallback(
    async (sessionId: string) => {
      if (!firebaseUser || !activeWorkspace) throw new Error('Workspace not ready.');
      const target = calls.find((c) => c.id === sessionId);
      await deleteConversationLogInDb(
        activeWorkspace.id,
        activeWorkspace.ownerId,
        firebaseUser.uid,
        sessionId,
        target?.isEscalated
      );
      setWidgetCalls((prev) => prev.filter((c) => c.id !== sessionId));
      setWidgetEscalations((prev) => prev.filter((e) => e.sessionId !== sessionId));
    },
    [firebaseUser, activeWorkspace, calls]
  );

  const resolveWidgetFeedback = useCallback(
    async (
      feedbackId: string,
      status: 'resolved' | 'dismissed',
      linkedQnaId?: string
    ) => {
      await resolvePublicWidgetFeedbackInDb(feedbackId, status, linkedQnaId);
      setPublicWidgetFeedback((prev) =>
        prev.map((item) =>
          item.id === feedbackId
            ? {
                ...item,
                status,
                ...(linkedQnaId ? { linkedQnaId } : {}),
              }
            : item
        )
      );
    },
    []
  );

  const deleteWidgetFeedback = useCallback(async (feedbackId: string) => {
    await deletePublicWidgetFeedbackInDb(feedbackId);
    setPublicWidgetFeedback((prev) => prev.filter((item) => item.id !== feedbackId));
  }, []);

  const agentsReady =
    !firebaseUser ||
    !isEmailVerified ||
    !activeWorkspace ||
    loadedAgentsWorkspaceId === activeWorkspace.id;

  const knowledgeReady =
    !firebaseUser ||
    !isEmailVerified ||
    !activeWorkspace ||
    loadedKnowledgeWorkspaceId === activeWorkspace.id;

  const callsReady =
    !firebaseUser ||
    !isEmailVerified ||
    !activeWorkspace ||
    loadedCallsWorkspaceId === activeWorkspace.id;

  const feedbackReady =
    !firebaseUser ||
    !isEmailVerified ||
    !activeWorkspace ||
    loadedFeedbackWorkspaceId === activeWorkspace.id;

  const isLoading = !authReady || !isReady || !agentsReady;

  return (
    <AppContext.Provider
      value={{
        authReady,
        isReady,
        isLoading,
        knowledgeReady,
        callsReady,
        feedbackReady,
        firebaseUser,
        isEmailVerified,
        backendError,
        theme,
        toggleTheme,
        setTheme,
        user,
        activeRole,
        workspaces,
        activeWorkspace,
        setActiveWorkspaceId,
        signInWithGoogle,
        signInWithEmail,
        registerWithEmail,
        sendPasswordReset,
        confirmPasswordResetCode,
        resendVerificationEmail,
        refreshAuthUser,
        completeCodeVerification,
        logout,
        updateUser,
        saveOnboardingProgress,
        selectPricingPlan,
        createWorkspace,
        updateWorkspace,
        agents,
        addAgent,
        updateAgent,
        deleteAgent,
        toggleAgentStatus,
        knowledgeSources,
        addWebsiteOrTextKnowledge,
        updateKnowledgeSource,
        uploadKnowledgeFile,
        deleteKnowledgeSource,
        products,
        addProduct,
        updateProduct,
        deleteProduct,
        importProducts,
        syncPublicWidgets,
        widgets,
        addWidget,
        updateWidget,
        deleteWidget,
        actions,
        addAction,
        updateAction,
        deleteAction,
        integrations,
        upsertAgentIntegration,
        deleteAgentIntegration,
        calls,
        deleteConversationLog,
        publicWidgetFeedback,
        resolveWidgetFeedback,
        deleteWidgetFeedback,
        leads,
        addLead,
        updateLeadStatus,
        updateLead,
        deleteLead,
        teamMembers,
        inviteTeamMember,
        updateTeamMemberRole,
        removeTeamMember,
        apiKeys,
        createApiKey,
        deleteApiKey,
        toasts,
        pushToast,
        dismissToast,
        cookieConsent,
        cookieBannerOpen,
        openCookieSettings,
        closeCookieBanner,
        acceptCookies,
        declineCookies,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
