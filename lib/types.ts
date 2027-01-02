export type AgentStatus = 'Active' | 'Draft' | 'Inactive';

export type AgentPersonality = 'Friendly' | 'Professional' | 'Casual';

export type WidgetPosition = 'bottom-right' | 'bottom-left';
export type WidgetTheme = 'light' | 'dark';
export type AutoOpenMode = 'DONT_OPEN' | 'ALWAYS_OPEN_WITH_DELAY';
export type IconSizeOption =
  | 'SMALL'
  | 'MEDIUM'
  | 'LARGE'
  | 'XL'
  | '2XL'
  | '3XL'
  | '4XL'
  | '5XL';
export type IconPositionOption = 'RIGHT' | 'LEFT';
export type IconShapeOption = 'CIRCLE' | 'SQUARE';
export type ChatModeOption = 'AGENT' | 'AI' | 'SCHEDULE' | 'CHOICE';
export type WorkingDayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export interface WorkingHoursInterval {
  start: string;
  end: string;
}

export interface WorkingHoursConfig {
  enabled: boolean;
  timezone: string;
  days: Record<WorkingDayKey, WorkingHoursInterval[]>;
  outsideHours: 'AI' | 'AGENT';
  awayMessage: string | null;
  liveMessage: string | null;
}

export interface PromptButtonItem {
  id: string;
  label: string;
  actionType: 'message' | 'link' | 'escalate';
  value: string;
  pages?: string[];
}

export interface MultilingualTextOverride {
  tooltip?: string;
  welcomeMessage?: string;
  placeholderText?: string;
  fallbackMessage?: string;
}

export interface MultilingualConfig {
  default?: string;
  supported?: string[];
  overrides?: Record<string, MultilingualTextOverride>;
}

export interface ChatbotWidgetConfig {
  tooltip?: string;
  placeholderText?: string;
  brandColor?: string;
  brandTextColor?: string;
  iconBackgroundColor?: string;
  iconBackgroundTransparent?: boolean;
  customIconSrc?: string;
  bubbleIconSrc?: string;
  botIconSrc?: string;
  agentIconSrc?: string;
  personIconSrc?: string;
  linkColor?: string;
  fontSize?: number;
  height?: number;
  externalLinkUrl?: string;
  hideSources?: boolean;
  hideTooltip?: boolean;
  hideFeedbackButtons?: boolean;
  hideBottomNavigation?: boolean;
  showMessagesTabForAnonymous?: boolean;
  hideRefreshButton?: boolean;
  hideExpandButton?: boolean;
  hideHomePage?: boolean;
  rtl?: boolean;
  stayOnHomeIfNoThread?: boolean;
  requireTermsAcceptance?: boolean;
  disclaimerText?: string;
  enableDarkMode?: boolean;
  autoOpenChatWindowInDesktop?: AutoOpenMode;
  autoOpenChatWindowDelayInDesktop?: number;
  autoOpenChatWindowInMobile?: AutoOpenMode;
  autoOpenChatWindowDelayInMobile?: number;
  distanceFromBottom?: number;
  distanceFromBottomInMobile?: number;
  horizontalDistance?: number;
  horizontalDistanceInMobile?: number;
  iconSize?: IconSizeOption;
  iconPosition?: IconPositionOption;
  iconShape?: IconShapeOption;
  chatMode?: ChatModeOption;
  personaId?: string;
  customPersona?: CustomPersonaConfig;
  fallbackMessage?: string;
  promptId?: string;
  workingHours?: WorkingHoursConfig;
  teamHoursOn?: boolean;
  humanSupportEnabled?: boolean;
  visitorChoiceQuestion?: string;
  visitorChoiceAiLabel?: string;
  visitorChoicePersonLabel?: string;
  supportEmail?: string;
  excludedPaths?: string[];
  disableSmartFollowUpPrompts?: boolean;
  smartFollowUpPromptsCount?: number;
  customFollowUpPrompts?: string[];
  quickPrompts?: string[];
  starterButtons?: PromptButtonItem[];
  followupButtons?: PromptButtonItem[];
  enablePageContextAwareness?: boolean;
  emailConversationToVisitor?: boolean;
  gptModel?: string;
  rateLimitThreadEnabled?: boolean;
  rateLimitThreadMaxMessages?: number;
  googleChatProjectNumber?: string;
  locale?: string;
  multilingual?: MultilingualConfig;
  chatHome?: {
    home?: string;
    addDetails?: string;
    startConversation?: string;
    starting?: string;
  };
  chatMessages?: {
    messages?: string;
    noMessages?: string;
    loginToSeeHistory?: string;
    historyShowsUpHere?: string;
    verifyEmail?: string;
    startConversation?: string;
    starting?: string;
  };
  chatMessage?: {
    botName?: string;
    yourName?: string;
    agentName?: string;
    escalationHeading?: string;
    escalationSubHeading?: string;
    yesContinue?: string;
    cancel?: string;
    conversationEscalated?: string;
    startNewConversation?: string;
    maxMessagesReached?: string;
    continueWithAI?: string;
    noReplyYet?: string;
    switchedToAI?: string;
    chatDisabled?: string;
    leadCollected?: string;
    scheduleAppointment?: string;
    bookInNewTab?: string;
    refreshingChat?: string;
    completeFormAbove?: string;
    acceptTerms?: string;
    confirmHuman?: string;
    agreeToTerms?: string;
    scrollToLatest?: string;
    aiDisclosure?: string;
  };
  chatTopMenu?: {
    connected?: string;
    disconnected?: string;
    connecting?: string;
    disconnecting?: string;
    reconnect?: string;
    refreshChat?: string;
    download?: string;
    messages?: string;
    account?: string;
    markAllAsRead?: string;
    language?: string;
  };
  chatAccount?: {
    account?: string;
    verifyEmail?: string;
    loginToSeeHistory?: string;
    emailLabel?: string;
    nameLabel?: string;
    phoneLabel?: string;
    submit?: string;
    sendingOtp?: string;
    verifyOtp?: string;
    sentOtpToEmail?: string;
    otp?: string;
    verifyAndContinue?: string;
    notReceivedOtpYet?: string;
    resend?: string;
    editDetails?: string;
    resetting?: string;
    verifying?: string;
    logout?: string;
    loggingOut?: string;
    verified?: string;
    edit?: string;
    update?: string;
    updating?: string;
  };
  leadForm?: {
    heading?: string;
    submittedMessage?: string;
    continueButton?: string;
    notNow?: string;
    submittingText?: string;
    disabledPlaceholder?: string;
    leadFormSubmittedMessage?: string;
    cardTitle?: string;
    fillInFields?: string;
    contactNeeded?: string;
    phoneNeedsCountryCode?: string;
    notSaved?: string;
  };
  leadCollection?: {
    nameField?: 'required' | 'optional' | 'off';
    emailField?: 'required' | 'optional' | 'off';
    phoneField?: 'required' | 'optional' | 'off';
    preChatCollect?: 'MANDATORY' | 'OPTIONAL' | 'DO_NOT_COLLECT';
    industryTemplate?: string;
    trigger?: 'intent' | 'unable_to_answer' | 'after_x_messages';
    messageCountTrigger?: number;
    customTriggerKeywords?: string;
    customFields?: {
      id: string;
      label: string;
      type: 'text' | 'email' | 'phone' | 'textarea';
      required: boolean;
    }[];
    bookingEnabled?: boolean;
    bookingLink?: string;
    calendlyConnected?: boolean;
    calendlyEventTypeName?: string;
    calendlyEventTypeDuration?: number;
    notificationsEnabled?: boolean;
    notifyEverySubmission?: boolean;
    notificationEmails?: string[];
    autoEscalate?: boolean;
  };
  humanSupport?: {
    showEscalationButtons?: boolean;
    replaceOtherSuggestions?: boolean;
    positiveFeedbackPrompt?: string;
    requestHumanSupportPrompt?: string;
    humanSupportConfirmationMessage?: string;
    escalationPolicy?: string;
    escalationNotificationsEnabled?: boolean;
    escalationEmails?: string[];
    newConversationNotificationsEnabled?: boolean;
    newConversationNotificationEmails?: string[];
  };
  autoSyncJobs?: AutoSyncJob[];
  dismissedAutoSyncUrls?: string[];
  blockedIps?: string[];
}

export type AutoSyncFrequency = 'daily' | 'weekly' | 'monthly' | 'never';

export type AutoSyncSourceType =
  | 'urls'
  | 'sitemap'
  | 'website'
  | 'youtube'
  | 'github'
  | 'documentation';

export interface AutoSyncJob {
  id: string;
  sourceId?: string;
  sourceName?: string;
  sourceUrl: string;
  sourceType: AutoSyncSourceType;
  frequency: AutoSyncFrequency;
  scanFrequency?: AutoSyncFrequency;
  createdAt?: string;
  startedAt?: string;
  totalRuns?: number;
  lastSyncedAt?: string;
  nextSyncAt?: string;
  status: 'idle' | 'syncing' | 'completed' | 'failed';
  pagesSynced?: number;
  enabled: boolean;
}

export interface VoiceOption {
  id: string;
  name: string;
  gender: 'Female' | 'Male' | 'Neutral';
  language: string;
  accent: string;
  tone: string;
}

export interface VoiceAgent {
  id: string;
  workspaceId: string;
  workspaceOwnerId: string;
  memberUids: string[];
  createdBy: string;
  name: string;
  businessName: string;
  description: string;
  personality: AgentPersonality;
  customInstructions: string;
  voiceId: string;
  voiceLabel: string;
  language: string;
  status: AgentStatus;
  websiteUrl?: string;
  welcomeMessage?: string;
  accentColor?: string;
  widgetPosition?: WidgetPosition;
  widgetTheme?: WidgetTheme;
  launcherLabel?: string;
  leadCaptureEnabled?: boolean;
  allowedDomains?: string[];
  widgetConfig?: ChatbotWidgetConfig;
  callsCount: number;
  avgDurationSec: number;
  leadsCaptured: number;
  updatedAt: string;
  createdAt?: string;
}

export type KnowledgeSourceType = 'website' | 'document' | 'text';
export type KnowledgeProcessingStatus =
  | 'queued'
  | 'crawling'
  | 'processing'
  | 'ready'
  | 'failed'
  | 'pending_milestone_3';

export interface KnowledgeSource {
  id: string;
  workspaceId: string;
  workspaceOwnerId: string;
  memberUids: string[];
  createdBy: string;
  agentId: string | 'all';
  sourceType: KnowledgeSourceType;
  sourceName: string;
  sourceUrl?: string;
  filePath?: string;
  fileSizeBytes?: number;
  content?: string;
  pageCount?: number;
  syncFrequency?: string;
  processingStatus: KnowledgeProcessingStatus;
  addedAt: string;
  updatedAt?: string;
}

export type CallOutcome = 'completed' | 'missed' | 'voicemail' | 'lead_captured';

export type EscalationStatus = 'open' | 'closed' | 'ai_resumed';

export interface HumanChatMessage {
  id: string;
  sender: 'visitor' | 'agent' | 'system';
  senderName: string;
  text: string;
  createdAtMs: number;
}

export interface ConversationMeta {
  title?: string;
  tags?: string[];
  important?: boolean;
  locked?: boolean;
  visitorIp?: string;
}

export interface EscalationSession {
  id: string;
  sessionId: string;
  workspaceId: string;
  workspaceOwnerId: string;
  agentId: string;
  agentName: string;
  hostDomain: string;
  status: EscalationStatus;
  escalationTrigger: string;
  lastMessage: string;
  unreadByAgent: boolean;
  messages: HumanChatMessage[];
  conversationMeta?: ConversationMeta;
  createdAtMs: number;
  updatedAtMs: number;
  timestamp: string;
}

export interface CallRecord {
  id: string;
  workspaceId: string;
  agentId: string;
  agentName: string;
  sourceDomain: string;
  callerName: string;
  durationSeconds: number;
  callStatus: CallOutcome;
  timestamp: string;
  transcript: string;
  createdAtMs?: number;
  isEscalated?: boolean;
  escalationStatus?: EscalationStatus;
  unreadByAgent?: boolean;
  escalationTrigger?: string;
  humanMessages?: HumanChatMessage[];
  conversationMeta?: ConversationMeta;
}

export type WorkspaceRole = 'owner' | 'admin' | 'member';

export type PlanTier = 'Starter' | 'Growth' | 'Basic' | 'Business' | 'Enterprise';
export type BillingCycle = 'monthly' | 'yearly';

export interface OnboardingData {
  referralSource?: string;
  companySize?: string;
  websiteUrl?: string;
  otherSourceSummary?: string;
  agentRole?: string;
  instructions?: string;
  techStack?: string[];
  deployChannels?: string[];
}

export interface Workspace {
  id: string;
  name: string;
  industry: string;
  timezone: string;
  ownerId: string;
  planName: PlanTier;
  subscriptionStatus: 'active' | 'trialing' | 'past_due' | 'canceled';
  memberUids: string[];
  role?: WorkspaceRole;
}

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  avatarUrl?: string;
  roleTitle: string;
  initials: string;
  onboardingCompleted: boolean;
  planSelected: boolean;
  selectedPlan?: PlanTier;
  billingCycle?: BillingCycle;
  onboardingData?: OnboardingData;
}

export interface TeamMember {
  id: string;
  workspaceId: string;
  workspaceOwnerId: string;
  memberUids: string[];
  userId: string;
  fullName: string;
  email: string;
  role: WorkspaceRole;
  status: 'Active' | 'Pending Invite';
  joinedAt: string;
}

export interface ApiKeyItem {
  id: string;
  workspaceId: string;
  workspaceOwnerId: string;
  memberUids: string[];
  createdBy: string;
  name: string;
  maskedKey: string;
  createdAt: string;
}

export type LeadStatus = 'New' | 'Contacted' | 'Qualified';

export interface Lead {
  id: string;
  workspaceId: string;
  workspaceOwnerId: string;
  memberUids: string[];
  agentId: string;
  agentName: string;
  visitorName: string;
  visitorEmail: string;
  visitorPhone?: string;
  company?: string;
  inquirySummary?: string;
  sourcePageUrl?: string;
  sessionId?: string;
  status: LeadStatus;
  starred?: boolean;
  archived?: boolean;
  storageCollection?: 'workspace' | 'public_widget';
  createdAt: string;
  createdAtMs?: number;
  updatedAt: string;
}

export interface PublicWidgetConfig {
  id: string;
  workspaceId: string;
  workspaceOwnerId: string;
  name: string;
  businessName: string;
  description?: string;
  personality: AgentPersonality;
  customInstructions: string;
  voiceId: string;
  voiceLabel: string;
  language: string;
  status: AgentStatus;
  websiteUrl?: string;
  welcomeMessage?: string;
  accentColor: string;
  widgetPosition: WidgetPosition;
  widgetTheme: WidgetTheme;
  launcherLabel?: string;
  leadCaptureEnabled: boolean;
  allowedDomains?: string[];
  widgetConfig?: ChatbotWidgetConfig;
}

export type WidgetSchemaFieldType = 'string' | 'number' | 'boolean' | 'array' | 'object';

export interface WidgetSchemaField {
  key: string;
  type: WidgetSchemaFieldType;
  description: string;
  required: boolean;
}

export interface WidgetNamedExample {
  id: string;
  name: string;
  data: Record<string, unknown>;
}

export interface AgentWidget {
  id: string;
  workspaceId: string;
  workspaceOwnerId: string;
  memberUids: string[];
  createdBy: string;
  agentId: string;
  name: string;
  description?: string;
  code: string;
  schemaFields: WidgetSchemaField[];
  defaultExample: Record<string, unknown>;
  namedExamples?: WidgetNamedExample[];
  createdAt?: string;
  updatedAt: string;
}

export type AgentActionType = 'show_widget' | 'call_api_and_show_widget';

export interface ActionHeaderEntry {
  key: string;
  value: string;
}

export interface AgentAction {
  id: string;
  workspaceId: string;
  workspaceOwnerId: string;
  memberUids: string[];
  createdBy: string;
  agentId: string;
  name: string;
  toolName: string;
  description: string;
  actionType: AgentActionType;
  enabled: boolean;
  widgetId: string;
  apiUrl?: string;
  apiMethod?: 'GET' | 'POST';
  apiHeaders?: ActionHeaderEntry[];
  syncInputsWithWidget?: boolean;
  inputFields: WidgetSchemaField[];
  createdAt?: string;
  updatedAt: string;
}

export interface InlineWidgetAttachment {
  widgetId: string;
  widgetName: string;
  actionId: string;
  actionName: string;
  code: string;
  data: Record<string, unknown>;
}

export interface CustomPersonaConfig {
  name: string;
  tone?: string;
  instructions: string;
}

export interface ChatBookingConfirmation {
  eventTypeName: string;
  startTime: string;
  friendlyTime: string;
  visitorName?: string;
  visitorEmail?: string;
  cancelUrl?: string;
  rescheduleUrl?: string;
}

export interface AgentIntegration {
  id: string;
  workspaceId: string;
  workspaceOwnerId: string;
  memberUids: string[];
  createdBy: string;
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
  createdAt?: string;
  updatedAt?: string;
}

export type CustomResponseDeliveryMode = 'exact' | 'ai';

export type FeedbackVoteValue = 'up' | 'down' | 'cleared';
export type FeedbackQueueStatus = 'open' | 'resolved' | 'dismissed';

export interface Product {
  id: string;
  workspaceId: string;
  workspaceOwnerId: string;
  memberUids: string[];
  createdBy: string;
  agentId: string;
  name: string;
  sku?: string;
  price?: number;
  currency?: string;
  description?: string;
  imageUrl?: string;
  category?: string;
  inStock: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductImageAttachment {
  productId?: string;
  name: string;
  sku?: string;
  priceText?: string;
  inStock?: boolean;
  category?: string;
  imageUrl: string;
  description?: string;
}

export interface PublicWidgetFeedback {
  id: string;
  sessionId: string;
  workspaceId: string;
  workspaceOwnerId: string;
  agentId: string;
  agentName: string;
  hostDomain?: string;
  turnKey: string;
  vote: FeedbackVoteValue;
  userQuestion: string;
  assistantReply: string;
  reason?: string;
  status: FeedbackQueueStatus;
  linkedQnaId?: string;
  createdAtMs: number;
  updatedAtMs: number;
}



