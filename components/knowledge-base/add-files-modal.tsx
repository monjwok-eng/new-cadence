'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileText,
  FolderGit2,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import {
  clearGoogleDriveConnection,
  connectGoogleDriveWithPopup,
  getGoogleDriveConnectionState,
} from '@/lib/google-drive';

export type AddFileSource =
  | 'local-files'
  | 'notion'
  | 'google-drive'
  | 'dropbox'
  | 'onedrive'
  | 'box'
  | 'github';

type ExternalSource = Exclude<AddFileSource, 'local-files'>;

interface ProviderItem {
  id: string;
  name: string;
  subtitle: string;
  mimeType?: string;
  sizeBytes?: number;
  webUrl?: string;
  extra?: Record<string, string>;
}

interface ActiveConnection {
  token: string;
  accountLabel: string;
}

interface MissingConfigInfo {
  provider: string;
  label: string;
  requiredEnvVars: string[];
  callbackUrl: string;
  dashboardUrl: string;
}

interface AddFilesModalProps {
  open: boolean;
  onClose: () => void;
  existingFilesCount: number;
  existingPagesUsed?: number;
  selectedAgentId: string;
  fallbackAgentId: string;
  activeWorkspaceId?: string;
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
  updateKnowledgeSource: (
    sourceId: string,
    updates: {
      sourceName?: string;
      sourceUrl?: string;
      content?: string;
      processingStatus?:
        | 'queued'
        | 'crawling'
        | 'processing'
        | 'ready'
        | 'failed';
    }
  ) => Promise<void>;
  pushToast: (toast: {
    title: string;
    description?: string;
    variant?: 'default' | 'success' | 'error';
  }) => void;
}

const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024;
const ALLOWED_EXTENSIONS = [
  '.pdf',
  '.docx',
  '.pptx',
  '.xlsx',
  '.csv',
  '.tsv',
  '.doc',
  '.txt',
  '.md',
  '.json',
  '.html',
  '.htm',
  '.xml',
  '.rtf',
  '.yaml',
  '.yml',
  '.log',
];

function providerDisplayLabel(source: AddFileSource): string {
  switch (source) {
    case 'local-files':
      return 'Local Files';
    case 'notion':
      return 'Notion';
    case 'google-drive':
      return 'Google Drive';
    case 'dropbox':
      return 'Dropbox';
    case 'onedrive':
      return 'OneDrive';
    case 'box':
      return 'Box';
    case 'github':
      return 'GitHub';
  }
}

function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function renderProviderLogo(source: AddFileSource, sizeClass = 'size-8') {
  if (source === 'local-files') {
    return <FileText aria-hidden="true" className="size-6 text-blue-500 mx-auto" />;
  }
  if (source === 'notion') {
    return (
      <svg
        aria-hidden="true"
        className={`${sizeClass} mx-auto`}
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 32 32"
      >
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M19.2481 4.05473L5.92831 5.03489C4.85427 5.12783 4.47998 5.828 4.47998 6.66739V21.2253C4.47998 21.8794 4.71329 22.4384 5.27435 23.1856L8.40546 27.245C8.91977 27.8987 9.38717 28.0386 10.3692 27.9918L25.8374 27.0584C27.1457 26.9655 27.5199 26.3585 27.5199 25.332V8.95397C27.5199 8.42337 27.3098 8.2701 26.6904 7.81827C26.6564 7.79341 26.621 7.76765 26.5845 7.74087L22.3326 4.75471C21.3046 4.00845 20.8837 3.91455 19.2481 4.05473ZM10.72 8.68533C9.45709 8.77054 9.17013 8.7899 8.45296 8.20772L6.6292 6.76129C6.44319 6.57425 6.53648 6.34093 7.00348 6.29465L19.8089 5.36135C20.8835 5.26783 21.4442 5.64172 21.8651 5.96819L24.0614 7.55479C24.1549 7.60126 24.3882 7.88087 24.1077 7.88087L10.883 8.67437L10.72 8.68533ZM9.24696 25.1918V11.2874C9.24696 10.681 9.4339 10.4008 9.99439 10.3537L25.1825 9.46747C25.6976 9.42081 25.9309 9.74766 25.9309 10.3537V24.1648C25.9309 24.7718 25.8372 25.2858 24.9957 25.332L10.4618 26.1724C9.62066 26.2186 9.24696 25.9391 9.24696 25.1918ZM23.5948 12.0333C23.688 12.4537 23.5948 12.8736 23.1734 12.9209L22.473 13.0603V23.3254C21.8651 23.6519 21.3044 23.8386 20.8372 23.8386C20.0892 23.8386 19.9019 23.6051 19.3416 22.9056L14.761 15.72V22.6723L16.2104 22.9991C16.2104 22.9991 16.2104 23.8386 15.041 23.8386L11.8172 24.0255C11.7235 23.8386 11.8172 23.3724 12.1442 23.279L12.9855 23.046V13.8538L11.8174 13.7603C11.7237 13.3399 11.957 12.7338 12.6118 12.6868L16.0702 12.4538L20.8372 19.733V13.2936L19.6218 13.1542C19.5285 12.6403 19.9019 12.2672 20.3692 12.2209L23.5948 12.0333Z"
          fill="#1E2226"
        />
      </svg>
    );
  }
  if (source === 'google-drive') {
    return (
      <svg
        aria-hidden="true"
        className={`${sizeClass} mx-auto`}
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 32 32"
      >
        <path
          d="M2 11.9556C2 8.47078 2 6.7284 2.67818 5.39739C3.27473 4.22661 4.22661 3.27473 5.39739 2.67818C6.7284 2 8.47078 2 11.9556 2H20.0444C23.5292 2 25.2716 2 26.6026 2.67818C27.7734 3.27473 28.7253 4.22661 29.3218 5.39739C30 6.7284 30 8.47078 30 11.9556V20.0444C30 23.5292 30 25.2716 29.3218 26.6026C28.7253 27.7734 27.7734 28.7253 26.6026 29.3218C25.2716 30 23.5292 30 20.0444 30H11.9556C8.47078 30 6.7284 30 5.39739 29.3218C4.22661 28.7253 3.27473 27.7734 2.67818 26.6026C2 25.2716 2 23.5292 2 20.0444V11.9556Z"
          fill="white"
        />
        <path
          d="M16.0019 12.4509L12.541 6.34322C12.6559 6.22622 12.7881 6.14948 12.9203 6.0979C11.8998 6.43379 11.4315 7.57986 11.4315 7.57986L5.10895 18.7348C5.01999 19.0845 4.99528 19.4003 5.0064 19.6783H11.9072L16.0019 12.4509Z"
          fill="#34A853"
        />
        <path
          d="M16.002 12.4509L20.0967 19.6783H26.9975C27.0086 19.4003 26.9839 19.0845 26.8949 18.7348L20.5724 7.57986C20.5724 7.57986 20.1029 6.43379 19.0835 6.0979C19.2145 6.14948 19.3479 6.22622 19.4628 6.34322L16.002 12.4509Z"
          fill="#FBBC05"
        />
        <path
          d="M16.0019 12.4512L19.4628 6.34346C19.3479 6.22646 19.2144 6.14973 19.0835 6.09815C18.9327 6.04908 18.7709 6.01637 18.5954 6.00757H18.4125H13.5913H13.4084C13.2342 6.01512 13.0711 6.04783 12.9203 6.09815C12.7894 6.14973 12.6559 6.22646 12.541 6.34346L16.0019 12.4512Z"
          fill="#188038"
        />
        <path
          d="M11.9082 19.6783L8.48687 25.7169C8.48687 25.7169 8.3732 25.6615 8.21875 25.547C8.70434 25.9207 9.17633 25.9999 9.17633 25.9999H22.6134C23.3547 25.9999 23.5092 25.7169 23.5092 25.7169C23.5116 25.7156 23.5129 25.7144 23.5153 25.7131L20.0965 19.6783H11.9082Z"
          fill="#4285F4"
        />
        <path
          d="M11.9086 19.6783H5.00781C5.04241 20.4986 5.39826 20.9779 5.39826 20.9779L5.65773 21.4283C5.67627 21.4547 5.68739 21.4698 5.68739 21.4698L6.25205 22.4611L7.51976 24.6677C7.55683 24.757 7.60008 24.8388 7.6458 24.9168C7.66309 24.9432 7.67915 24.9721 7.69769 24.9973C7.70263 25.0048 7.70757 25.0124 7.71252 25.0199C7.86944 25.2413 8.04489 25.4124 8.22034 25.547C8.37479 25.6628 8.48847 25.7169 8.48847 25.7169L11.9086 19.6783Z"
          fill="#1967D2"
        />
        <path
          d="M20.0967 19.6783H26.9974C26.9628 20.4986 26.607 20.9779 26.607 20.9779L26.3475 21.4283C26.329 21.4547 26.3179 21.4698 26.3179 21.4698L25.7532 22.4611L24.4855 24.6677C24.4484 24.757 24.4052 24.8388 24.3595 24.9168C24.3422 24.9432 24.3261 24.9721 24.3076 24.9973C24.3026 25.0048 24.2977 25.0124 24.2927 25.0199C24.1358 25.2413 23.9604 25.4124 23.7849 25.547C23.6305 25.6628 23.5168 25.7169 23.5168 25.7169L20.0967 19.6783Z"
          fill="#EA4335"
        />
      </svg>
    );
  }
  if (source === 'dropbox') {
    return (
      <svg
        aria-hidden="true"
        className={`${sizeClass} mx-auto`}
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 32 32"
      >
        <circle cx="16" cy="16" r="14" fill="#0061FF" />
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M11.5 9L7 11.6471L11.5 14.2941L7 16.9412L11.5 19.5882L16 16.9412L20.5 19.5882L25 16.9412L20.5 14.2941L25 11.6471L20.5 9L16 11.6471L11.5 9ZM16 11.6471L20.5 14.2941L16 16.9412L11.5 14.2941L16 11.6471Z"
          fill="white"
        />
        <path d="M11.5 21.3529L16 18.7059L20.5 21.3529L16 24L11.5 21.3529Z" fill="white" />
      </svg>
    );
  }
  if (source === 'onedrive') {
    return (
      <svg
        aria-hidden="true"
        className={`${sizeClass} mx-auto`}
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 32 32"
      >
        <mask
          id="mask0_kb_onedrive_modal"
          maskUnits="userSpaceOnUse"
          x="2"
          y="7"
          width="28"
          height="18"
          style={{ maskType: 'alpha' }}
        >
          <path
            d="M8.85106 25C5.0673 25 2 21.9108 2 18.1C2 14.3729 4.93407 11.3361 8.60286 11.2045C10.1159 8.6845 12.8626 7 16 7C20.052 7 23.4523 9.80964 24.385 13.6001C27.4902 13.6242 30 16.167 30 19.3C30 22.3474 27.375 25 24.6383 24.9922L8.85106 25Z"
            fill="#C4C4C4"
          />
        </mask>
        <g mask="url(#mask0_kb_onedrive_modal)">
          <path
            d="M8.85091 25.0003C6.70547 25.0003 4.79038 24.0071 3.53418 22.4523L17.7871 16.3003L28.8698 22.7184C27.893 24.0292 26.4178 25.0003 24.7499 24.9925C22.2342 25.0003 12.5545 25.0003 8.85091 25.0003Z"
            fill="#28A8EA"
          />
          <path
            d="M24.3807 13.5835L17.7871 16.3001L28.8699 22.7182C29.5795 21.7659 29.9999 20.5825 29.9999 19.3002C29.9999 16.1672 27.4901 13.6245 24.3849 13.6004C24.3835 13.5947 24.3821 13.5891 24.3807 13.5835Z"
            fill="#50D9FF"
          />
          <path
            d="M8.18164 11.2325L17.7873 16.3L24.3809 13.5833C23.4422 9.80135 20.046 7 16 7C12.8626 7 10.1159 8.6845 8.60287 11.2045C8.46133 11.2095 8.32087 11.2189 8.18164 11.2325Z"
            fill="#0364B8"
          />
          <path
            d="M3.53431 22.4519L17.7872 16.2999L8.18162 11.2324C4.71203 11.5713 2 14.5166 2 18.0999C2 19.7499 2.57505 21.2646 3.53431 22.4519Z"
            fill="#1464B7"
          />
        </g>
      </svg>
    );
  }
  if (source === 'box') {
    return (
      <svg
        aria-hidden="true"
        className={`${sizeClass} mx-auto`}
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 32 32"
      >
        <path
          d="M30.9854 22.8392C31.3756 23.3856 31.2976 24.088 30.8293 24.4783C30.2829 24.8685 29.5024 24.7905 29.1122 24.3222L26.3805 20.81L23.7268 24.2441C23.3366 24.7905 22.5561 24.7905 22.0098 24.4002C21.4634 24.01 21.3854 23.3075 21.7756 22.7612L24.8976 18.7027L21.7756 14.6441C21.3854 14.0978 21.5415 13.3173 22.0098 12.9271C22.5561 12.5368 23.3366 12.6929 23.7268 13.1612L26.3805 16.6734L29.1122 13.3173C29.5024 12.771 30.2049 12.6929 30.8293 13.0832C31.3756 13.4734 31.3756 14.2539 30.9854 14.8002L27.9415 18.7807L30.9854 22.8392ZM16.7805 22.371C14.7512 22.371 13.1122 20.81 13.1122 18.7807C13.1122 16.8295 14.7512 15.1905 16.7805 15.1905C18.8098 15.1905 20.4488 16.8295 20.4488 18.7807C20.3707 20.81 18.7317 22.371 16.7805 22.371ZM6.00976 22.371C3.98049 22.371 2.34146 20.81 2.34146 18.7807C2.34146 16.8295 3.98049 15.1905 6.00976 15.1905C8.03902 15.1905 9.67805 16.8295 9.67805 18.7807C9.67805 20.81 8.03902 22.371 6.00976 22.371ZM16.7805 12.849C14.5171 12.849 12.4878 14.0978 11.4732 15.971C10.4585 14.0978 8.42927 12.849 6.0878 12.849C4.68293 12.849 3.43415 13.3173 2.41951 14.0197V9.02461C2.41951 8.40022 1.87317 7.85388 1.24878 7.85388C0.546341 7.85388 0 8.40022 0 9.02461V18.8588C0.0780488 22.1368 2.73171 24.7124 6.00976 24.7124C8.35122 24.7124 10.3805 23.3856 11.3951 21.5124C12.4098 23.3856 14.439 24.7124 16.7024 24.7124C20.0585 24.7124 22.7902 22.0588 22.7902 18.7027C22.8683 15.5027 20.1366 12.849 16.7805 12.849Z"
          fill="#0071F7"
        />
      </svg>
    );
  }
  return (
    <svg
      aria-hidden="true"
      className={`${sizeClass} mx-auto`}
      xmlns="http://www.w3.org/2000/svg"
      fill="currentColor"
      viewBox="0 0 32 32"
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M16 2C8.268 2 2 8.268 2 16c0 6.194 4.018 11.448 9.595 13.292.701.13.959-.304.959-.676 0-.333-.012-1.216-.019-2.386-3.891.845-4.712-1.876-4.712-1.876-.639-1.623-1.56-2.054-1.56-2.054-1.275-.871.096-.854.096-.854 1.411.099 2.153 1.448 2.153 1.448 1.253 2.148 3.289 1.527 4.091 1.168.128-.908.49-1.527.892-1.878-3.117-.354-6.395-1.559-6.395-6.938 0-1.532.548-2.785 1.446-3.766-.145-.355-.627-1.782.137-3.714 0 0 1.179-.377 3.861 1.439a13.376 13.376 0 0 1 3.517-.473c1.193.006 2.394.161 3.517.473 2.68-1.816 3.857-1.439 3.857-1.439.766 1.932.284 3.359.139 3.714.901.981 1.444 2.234 1.444 3.766 0 5.392-3.283 6.58-6.409 6.929.504.434.952 1.29.952 2.601 0 1.878-.017 3.394-.017 3.853 0 .375.253.812.966.675C25.986 27.443 30 22.192 30 16c0-7.732-6.268-14-14-14z"
        fill="#1E2226"
      />
    </svg>
  );
}

const SOURCE_OPTIONS: { id: AddFileSource; title: string; desc: string }[] = [
  { id: 'local-files', title: 'Local Files', desc: 'Upload files from your system' },
  { id: 'notion', title: 'Notion', desc: 'Import files from Notion' },
  { id: 'google-drive', title: 'Google Drive', desc: 'Import files from Google Drive' },
  { id: 'dropbox', title: 'Dropbox', desc: 'Import files from Dropbox' },
  { id: 'onedrive', title: 'OneDrive', desc: 'Import files from OneDrive' },
  { id: 'box', title: 'Box', desc: 'Import files from Box' },
  { id: 'github', title: 'GitHub', desc: 'Import files from GitHub' },
];

export function AddFilesModal({
  open,
  onClose,
  existingFilesCount,
  existingPagesUsed = 0,
  selectedAgentId,
  fallbackAgentId,
  activeWorkspaceId,
  uploadKnowledgeFile,
  updateKnowledgeSource,
  pushToast,
}: AddFilesModalProps) {
  const [addFileSource, setAddFileSource] = useState<AddFileSource | null>(null);
  const remainingPages = Math.max(0, 100000 - existingPagesUsed);

  // Local files upload state
  const localInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [docError, setDocError] = useState('');
  const [uploadingDocs, setUploadingDocs] = useState(false);

  // External connections state (held strictly in React memory)
  const [connections, setConnections] = useState<
    Partial<Record<ExternalSource, ActiveConnection>>
  >(() => {
    const drive = getGoogleDriveConnectionState();
    if (drive.connected && drive.accessToken) {
      return {
        'google-drive': {
          token: drive.accessToken,
          accountLabel: drive.accountLabel || 'Google Drive Account',
        },
      };
    }
    return {};
  });
  const [connectionDropdownOpen, setConnectionDropdownOpen] = useState(false);
  const [settingsPanelOpen, setSettingsPanelOpen] = useState(false);
  const [connectingProvider, setConnectingProvider] = useState(false);
  const [providerError, setProviderError] = useState('');
  const [missingConfig, setMissingConfig] = useState<MissingConfigInfo | null>(null);
  const [copiedCallback, setCopiedCallback] = useState(false);

  // Connected provider items browser
  const [providerItems, setProviderItems] = useState<ProviderItem[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [itemSearchQuery, setItemSearchQuery] = useState('');
  const [githubSelectedRepo, setGithubSelectedRepo] = useState<string | null>(null);
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [importingItems, setImportingItems] = useState(false);

  const resetModalState = () => {
    setAddFileSource(null);
    setSelectedFiles([]);
    setDocError('');
    setIsDragging(false);
    setConnectionDropdownOpen(false);
    setSettingsPanelOpen(false);
    setProviderError('');
    setMissingConfig(null);
    setProviderItems([]);
    setSelectedItemIds([]);
    setItemSearchQuery('');
    setGithubSelectedRepo(null);
  };

  const handleClose = () => {
    resetModalState();
    onClose();
  };

  const handleBackToPicker = () => {
    setAddFileSource(null);
    setDocError('');
    setProviderError('');
    setMissingConfig(null);
    setConnectionDropdownOpen(false);
    setSettingsPanelOpen(false);
    setProviderItems([]);
    setSelectedItemIds([]);
    setItemSearchQuery('');
    setGithubSelectedRepo(null);
  };

  // Load items when an external provider is active and connected
  const activeExternalSource: ExternalSource | null =
    addFileSource && addFileSource !== 'local-files' ? addFileSource : null;
  const activeConnection = activeExternalSource ? connections[activeExternalSource] || null : null;
  const activeConnectionToken = activeConnection?.token || '';

  const fetchProviderItems = async (
    provider: ExternalSource,
    token: string,
    search = '',
    repo?: string | null
  ) => {
    setLoadingItems(true);
    setProviderError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('q', search.trim());
      if (provider === 'github' && repo) params.set('repo', repo);
      const res = await fetch(
        `/api/integrations/${provider}/items${params.toString() ? `?${params.toString()}` : ''}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          if (provider === 'google-drive') {
            clearGoogleDriveConnection();
          }
          setConnections((prev) => {
            const next = { ...prev };
            delete next[provider];
            return next;
          });
        }
        throw new Error(data?.error || `Failed to load files from ${providerDisplayLabel(provider)}.`);
      }
      setProviderItems(Array.isArray(data?.items) ? data.items : []);
    } catch (err) {
      setProviderError(err instanceof Error ? err.message : 'Unable to load files.');
      setProviderItems([]);
    } finally {
      setLoadingItems(false);
    }
  };

  useEffect(() => {
    if (!open || !activeExternalSource || !activeConnectionToken) return;
    let cancelled = false;
    const provider = activeExternalSource;
    const token = activeConnectionToken;
    const repo = githubSelectedRepo;

    const loadInitialItems = async () => {
      await Promise.resolve();
      if (cancelled) return;
      setLoadingItems(true);
      setProviderError('');
      try {
        const params = new URLSearchParams();
        if (provider === 'github' && repo) params.set('repo', repo);
        const res = await fetch(
          `/api/integrations/${provider}/items${params.toString() ? `?${params.toString()}` : ''}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          if (res.status === 401) {
            if (provider === 'google-drive') {
              clearGoogleDriveConnection();
            }
            setConnections((prev) => {
              const next = { ...prev };
              delete next[provider];
              return next;
            });
          }
          throw new Error(
            data?.error || `Failed to load files from ${providerDisplayLabel(provider)}.`
          );
        }
        setProviderItems(Array.isArray(data?.items) ? data.items : []);
      } catch (err) {
        if (!cancelled) {
          setProviderError(err instanceof Error ? err.message : 'Unable to load files.');
          setProviderItems([]);
        }
      } finally {
        if (!cancelled) {
          setLoadingItems(false);
        }
      }
    };

    void loadInitialItems();
    return () => {
      cancelled = true;
    };
  }, [open, activeExternalSource, activeConnectionToken, githubSelectedRepo]);

  // Listen for 3P OAuth popup postMessage completion
  useEffect(() => {
    if (!open) return;
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) {
        return;
      }
      const data = event.data;
      if (!data || typeof data !== 'object') return;

      if (data.type === 'CADENCE_OAUTH_SUCCESS' && data.provider && data.sealedSession) {
        const provider = data.provider as ExternalSource;
        const label = String(data.accountLabel || `${providerDisplayLabel(provider)} Account`);
        setConnections((prev) => ({
          ...prev,
          [provider]: {
            token: String(data.sealedSession),
            accountLabel: label,
          },
        }));
        setMissingConfig(null);
        setProviderError('');
        setConnectingProvider(false);
        pushToast({
          title: `${providerDisplayLabel(provider)} connected`,
          description: `Connected to ${label}.`,
          variant: 'success',
        });
      } else if (data.type === 'CADENCE_OAUTH_ERROR') {
        setConnectingProvider(false);
        setProviderError(String(data.error || 'Account connection failed.'));
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [open, pushToast]);

  if (!open) return null;

  const handleQueueFiles = (incoming: FileList | File[]) => {
    setDocError('');
    const nextList: File[] = [...selectedFiles];
    const errors: string[] = [];

    for (const file of Array.from(incoming)) {
      const lower = file.name.toLowerCase();
      const validExt =
        ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext)) || file.type.startsWith('text/');
      if (!validExt) {
        errors.push(
          `"${file.name}" is not a supported format (PDF, DOCX, PPTX, XLSX, CSV, DOC, TXT, MD, JSON).`
        );
        continue;
      }
      if (file.size <= 0 || file.size > MAX_FILE_SIZE_BYTES) {
        errors.push(`"${file.name}" must be between 1 byte and 25 MB.`);
        continue;
      }
      const duplicate = nextList.some((f) => f.name === file.name && f.size === file.size);
      if (!duplicate) {
        nextList.push(file);
      }
    }

    if (errors.length > 0) {
      setDocError(errors[0]);
    }
    setSelectedFiles(nextList);
  };

  const extractLocalFileText = async (file: File): Promise<string> => {
    const lower = file.name.toLowerCase();
    if (
      lower.endsWith('.txt') ||
      lower.endsWith('.md') ||
      lower.endsWith('.csv') ||
      lower.endsWith('.tsv') ||
      lower.endsWith('.json') ||
      lower.endsWith('.yaml') ||
      lower.endsWith('.yml') ||
      lower.endsWith('.log')
    ) {
      const rawText = await file.text().catch(() => '');
      const clean = rawText.replace(/\u0000/g, '').replace(/[<>]/g, '').trim();
      if (clean.length > 0) {
        return clean.slice(0, 19500);
      }
    }

    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/kb/extract', {
        method: 'POST',
        body: formData,
      });
      if (res.ok) {
        const data = await res.json();
        if (typeof data?.extractedText === 'string' && data.extractedText.trim().length > 0) {
          return data.extractedText.slice(0, 19500);
        }
      }
    } catch {
      // Fall back to local extraction below
    }

    const rawFallback = await file.text().catch(() => '');
    const asciiRuns = rawFallback
      .replace(/[^\x20-\x7E\n\r\t]/g, ' ')
      .replace(/\s+/g, ' ')
      .replace(/[<>]/g, '')
      .trim();
    return asciiRuns.length >= 60
      ? asciiRuns.slice(0, 19500)
      : `Document uploaded: ${file.name} (${file.size} bytes). Official uploaded knowledge file.`;
  };

  const handleUploadLocalFiles = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedFiles.length === 0 || uploadingDocs) return;
    setDocError('');
    setUploadingDocs(true);
    const targetAgentId = selectedAgentId === 'all' ? fallbackAgentId || 'all' : selectedAgentId;

    try {
      let uploadedCount = 0;
      for (const file of selectedFiles) {
        const fileText = await extractLocalFileText(file);
        const uploadedId = await uploadKnowledgeFile(targetAgentId, file, {
          sourceName: file.name.slice(0, 200),
          content: fileText.slice(0, 19500),
          processingStatus: 'ready',
        });

        if (uploadedId) {
          if (activeWorkspaceId && fileText.trim().length >= 10) {
            await fetch('/api/kb/process', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                workspaceId: activeWorkspaceId,
                sourceId: uploadedId,
                action: 'process',
                textContent: fileText.slice(0, 19500),
              }),
            }).catch(() => null);
          }
          uploadedCount += 1;
        }
      }

      if (uploadedCount === 0) {
        throw new Error('Could not save uploaded files to your knowledge base.');
      }

      if (localInputRef.current) localInputRef.current.value = '';
      handleClose();
      pushToast({
        title: `${uploadedCount} ${uploadedCount === 1 ? 'file' : 'files'} uploaded & trained`,
        description: 'Files extracted and synced to your knowledge base.',
        variant: 'success',
      });
    } catch (err) {
      setDocError(err instanceof Error ? err.message : 'Unable to upload files.');
    } finally {
      setUploadingDocs(false);
    }
  };

  const handleConnectProvider = async (provider: ExternalSource) => {
    setProviderError('');
    setMissingConfig(null);
    setConnectionDropdownOpen(false);
    setConnectingProvider(true);

    try {
      if (provider === 'google-drive') {
        const res = await connectGoogleDriveWithPopup();
        setConnections((prev) => ({
          ...prev,
          'google-drive': {
            token: res.accessToken,
            accountLabel: res.accountLabel,
          },
        }));
        pushToast({
          title: 'Google Drive connected',
          description: `Connected as ${res.accountLabel}.`,
          variant: 'success',
        });
        setConnectingProvider(false);
        return;
      }

      const res = await fetch(`/api/integrations/${provider}/auth-url`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Unable to start connection.');
      }

      if (!data.configured) {
        setMissingConfig({
          provider: data.provider,
          label: data.label,
          requiredEnvVars: data.requiredEnvVars || [],
          callbackUrl: data.callbackUrl || '',
          dashboardUrl: data.dashboardUrl || '',
        });
        setConnectingProvider(false);
        return;
      }

      const popup = window.open(
        data.url,
        `cadence_oauth_${provider}`,
        'width=600,height=720,noopener=false'
      );
      if (!popup) {
        setProviderError('Popup was blocked by your browser. Please allow popups for this site and click Connect Account again.');
        setConnectingProvider(false);
      }
    } catch (err) {
      setProviderError(err instanceof Error ? err.message : 'Failed to connect account.');
      setConnectingProvider(false);
    }
  };

  const handleDisconnectProvider = (provider: ExternalSource) => {
    if (provider === 'google-drive') {
      clearGoogleDriveConnection();
    }
    setConnections((prev) => {
      const next = { ...prev };
      delete next[provider];
      return next;
    });
    setProviderItems([]);
    setSelectedItemIds([]);
    setGithubSelectedRepo(null);
    setConnectionDropdownOpen(false);
    setSettingsPanelOpen(false);
  };

  const handleImportSelected = async () => {
    if (!activeExternalSource || !activeConnection || selectedItemIds.length === 0 || importingItems) {
      return;
    }

    setImportingItems(true);
    setProviderError('');
    const targetAgentId = selectedAgentId === 'all' ? fallbackAgentId || 'all' : selectedAgentId;

    try {
      let importedCount = 0;
      const itemsToImport = providerItems.filter((item) => selectedItemIds.includes(item.id));

      for (const item of itemsToImport) {
        const res = await fetch(`/api/integrations/${activeExternalSource}/import`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${activeConnection.token}`,
          },
          body: JSON.stringify({
            id: item.id,
            name: item.name,
            mimeType: item.mimeType,
            webUrl: item.webUrl,
            extra: item.extra,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || `Failed to import "${item.name}".`);
        }

        const extractedText = String(data.extractedText || '').slice(0, 19500);
        const safeFileName = String(data.fileName || `${item.name}.txt`);
        const fileBlob = new File([extractedText], safeFileName, { type: 'text/plain' });

        const uploadedId = await uploadKnowledgeFile(targetAgentId, fileBlob, {
          sourceName: `${providerDisplayLabel(activeExternalSource)}: ${data.originalName || item.name}`.slice(0, 200),
          ...(data.sourceUrl ? { sourceUrl: String(data.sourceUrl).slice(0, 1000) } : {}),
          content: extractedText,
          processingStatus: 'ready',
        });
        if (uploadedId) {
          if (activeWorkspaceId && extractedText.trim().length >= 10) {
            await fetch('/api/kb/process', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                workspaceId: activeWorkspaceId,
                sourceId: uploadedId,
                action: 'process',
                textContent: extractedText,
              }),
            }).catch(() => null);
          }
          importedCount += 1;
        }
      }

      handleClose();
      pushToast({
        title: `Imported ${importedCount} ${importedCount === 1 ? 'file' : 'files'} from ${providerDisplayLabel(activeExternalSource)}`,
        description: 'Files processed and synced to your knowledge base.',
        variant: 'success',
      });
    } catch (err) {
      setProviderError(err instanceof Error ? err.message : 'Unable to import selected files.');
    } finally {
      setImportingItems(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center overflow-y-auto bg-gray-950/40 p-3 text-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-files-modal-title"
    >
      {/* Picker Modal */}
      {addFileSource === null && (
        <div className="relative flex max-h-[calc(100dvh-1.5rem)] w-full flex-col overflow-hidden rounded-2xl bg-white text-left shadow-xl transition-all sm:max-h-[calc(100dvh-2rem)] sm:max-w-3xl">
          <div className="flex shrink-0 items-start gap-4 px-4 py-4 sm:gap-6 sm:px-6 sm:py-5">
            <div className="min-w-0 flex-1">
              <h3 className="text-base font-medium text-gray-950 sm:text-lg" id="add-files-modal-title">
                Add Files
              </h3>
              <Link
                href="/docs/guides/knowledge-sync"
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-2.5 text-sm font-medium text-gray-500 transition-all duration-150 hover:text-gray-900 mt-2"
              >
                <BookOpen aria-hidden="true" className="h-5 w-5 shrink-0" />
                <span className="inline-flex items-center gap-1">
                  Read the guide
                  <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
                </span>
              </Link>
              <p className="text-sm font-normal text-gray-600 mt-1">
                Add files from multiple sources.
              </p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="shrink-0 text-gray-600 transition-all duration-150 -mx-1.5 -my-1 rounded-lg p-1.5 hover:bg-gray-100 hover:text-gray-950"
            >
              <span className="sr-only">Close Modal</span>
              <X aria-hidden="true" className="size-5" />
            </button>
          </div>

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto border-t border-gray-200 p-4 sm:space-y-6 sm:border-y sm:p-6">
            <p className="text-sm font-medium text-gray-950">Choose a type to add files:</p>
            <div className="grid grid-cols-2 gap-3 text-center sm:gap-4 lg:grid-cols-3">
              {SOURCE_OPTIONS.map((opt) => (
                <div
                  key={opt.id}
                  className="relative rounded-xl border border-gray-200 bg-white p-3 shadow-xs transition-all duration-200 hover:border-blue-500 sm:p-4"
                >
                  {renderProviderLogo(opt.id)}
                  <p className="mt-2.5 text-sm font-medium text-gray-950 sm:mt-3">
                    {opt.title}
                    <button
                      type="button"
                      onClick={() => {
                        setAddFileSource(opt.id);
                        setDocError('');
                        setProviderError('');
                        setMissingConfig(null);
                      }}
                      className="cursor-pointer focus:outline-none"
                    >
                      <span className="absolute inset-0" aria-hidden="true" />
                    </button>
                  </p>
                  <p className="mt-1 text-xs font-normal leading-snug text-gray-600 sm:text-sm">
                    {opt.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Local Files -> Manually Upload Files Modal */}
      {addFileSource === 'local-files' && (
        <form
          onSubmit={handleUploadLocalFiles}
          className="relative flex max-h-[calc(100dvh-1.5rem)] w-full flex-col overflow-hidden rounded-2xl bg-white text-left shadow-xl transition-all sm:max-h-[calc(100dvh-2rem)] sm:max-w-3xl"
        >
          <div className="flex shrink-0 items-start gap-4 px-4 py-4 sm:gap-6 sm:px-6 sm:py-5">
            <div className="min-w-0 flex-1">
              <button
                type="button"
                onClick={handleBackToPicker}
                className="inline-flex items-center gap-2 text-sm font-medium text-gray-600 transition-all duration-200 hover:text-gray-950"
              >
                <svg
                  aria-hidden="true"
                  className="size-5"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeMiterlimit={16}
                    strokeWidth={1.5}
                    d="m12.5 5-5 5 5 5"
                  />
                </svg>
                Back
              </button>
              <h3 className="text-base font-medium text-gray-950 mt-2 sm:text-lg" id="add-files-modal-title">
                Manually Upload Files
              </h3>
              <Link
                href="/docs/guides/knowledge-sync"
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-2.5 text-sm font-medium text-gray-500 transition-all duration-150 hover:text-gray-900 mt-2"
              >
                <BookOpen aria-hidden="true" className="h-5 w-5 shrink-0" />
                <span className="inline-flex items-center gap-1">
                  Read the guide
                  <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
                </span>
              </Link>
              <p className="text-sm font-normal text-gray-600 mt-1">
                Manually upload important documents and organize them into folders.
              </p>
              <p className="text-sm font-normal text-gray-600 mt-1 tabular-nums">
                You have {remainingPages.toLocaleString()} pages left. Every 2,500 characters of text is one page, so one long document can use many pages.
              </p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="text-gray-600 transition-all duration-150 -mx-1.5 -my-1 rounded-lg p-1.5 hover:bg-gray-100 hover:text-gray-950"
            >
              <span className="sr-only">Close Modal</span>
              <X aria-hidden="true" className="size-5" />
            </button>
          </div>

          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto border-y border-gray-200 p-4 sm:space-y-6 sm:p-6">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                  handleQueueFiles(e.dataTransfer.files);
                }
              }}
              onClick={() => localInputRef.current?.click()}
              className={`w-full cursor-pointer space-y-3 rounded-xl border border-dashed p-5 text-center shadow-xs transition-all duration-200 sm:space-y-4 sm:p-8 ${
                isDragging
                  ? 'border-blue-500 bg-blue-50/60'
                  : 'border-gray-300 bg-gray-50 hover:bg-white'
              }`}
            >
              <svg
                aria-hidden="true"
                className="size-8 text-gray-600 mx-auto"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 32 32"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M23.303 12.015h.03c3.314 0 6 2.691 6 6.01A6.008 6.008 0 0 1 24 24m-.697-11.985c.02-.22.03-.443.03-.668C23.333 7.289 20.05 4 16 4c-3.836 0-6.984 2.95-7.306 6.71m14.61 1.305a7.32 7.32 0 0 1-1.647 4.007M8.694 10.71a6.675 6.675 0 0 0-6.027 6.649A6.678 6.678 0 0 0 8 23.903m.694-13.194a6.63 6.63 0 0 1 4.64 1.305M12.667 21.334 16 18l3.333 3.334M16 28v-9.188"
                />
              </svg>
              <div>
                <p className="text-sm font-medium text-gray-950">
                  Choose one or more files to upload
                </p>
                <p className="text-xs font-normal text-gray-600 mt-1">
                  PDF, DOCX, PPTX and XLSX files up to 1 GB, other formats (CSV, DOC, etc.) up to 25 MB each.
                </p>
              </div>
              <input
                ref={localInputRef}
                name="files"
                type="file"
                className="hidden"
                aria-label="Files"
                multiple
                accept=".pdf,.docx,.pptx,.xlsx,.csv,.tsv,.doc,.txt,.md,.json,.html,.htm,.xml,.rtf,.yaml,.yml,.log"
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    handleQueueFiles(e.target.files);
                  }
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  localInputRef.current?.click();
                }}
                className="relative inline-flex items-center justify-center gap-2 bg-white text-base font-medium tracking-tight text-gray-950 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-200 rounded-lg px-2.5 py-1.5 hover:bg-gray-50 sm:text-sm"
              >
                <span className="relative">Browse File</span>
              </button>
            </div>

            <div className="space-y-4">
              {docError && (
                <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                  <AlertCircle className="size-4 shrink-0 mt-0.5" />
                  <span>{docError}</span>
                </div>
              )}

              {selectedFiles.length > 0 && (
                <div className="space-y-2.5">
                  {selectedFiles.map((file, idx) => (
                    <div
                      key={`${file.name}-${file.size}-${idx}`}
                      className="flex items-center justify-between gap-4 rounded-xl border border-gray-200 bg-white px-4 py-3 shadow-xs"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                          <FileText aria-hidden="true" className="size-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-gray-950">{file.name}</p>
                          <p className="text-xs text-gray-500 tabular-nums">
                            {formatBytes(file.size)}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedFiles((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label={`Remove ${file.name}`}
                        className="rounded-lg p-1.5 text-red-600 transition-colors hover:bg-red-50"
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 bg-gray-50 px-4 py-4 sm:gap-6 sm:px-6 sm:py-5">
            <div className="text-xs text-gray-500 tabular-nums">
              {selectedFiles.length > 0
                ? `${selectedFiles.length} ${selectedFiles.length === 1 ? 'file' : 'files'} selected · ${existingFilesCount} stored`
                : ''}
            </div>
            <div className="flex items-center justify-end gap-3">
              <button
                type="submit"
                disabled={selectedFiles.length === 0 || uploadingDocs}
                className="relative inline-flex items-center justify-center gap-2 rounded-lg bg-blue-500 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition-all duration-200 hover:bg-blue-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {uploadingDocs && <Loader2 className="size-4 animate-spin" />}
                {uploadingDocs ? 'Uploading Files...' : 'Upload Files'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* External Data Source Connections Modal */}
      {activeExternalSource && (
        <div className="relative flex max-h-[calc(100dvh-1.5rem)] w-full flex-col overflow-hidden rounded-2xl bg-white text-left shadow-xl transition-all sm:max-h-[calc(100dvh-2rem)] sm:max-w-3xl">
          <div className="shrink-0 px-4 py-4 sm:px-6 sm:py-5">
            <button
              type="button"
              onClick={handleBackToPicker}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 transition-colors hover:text-gray-950"
            >
              <ChevronLeft aria-hidden="true" className="size-4" />
              Back to all external data sources
            </button>

            <div className="mt-3 flex flex-wrap items-start justify-between gap-3 sm:gap-4">
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-medium text-gray-950 sm:text-lg" id="add-files-modal-title">
                  Manage {providerDisplayLabel(activeExternalSource)} Connections
                </h3>
                <Link
                  href="/docs/guides/knowledge-sync"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition-all duration-150 hover:text-gray-900 mt-1.5"
                >
                  <BookOpen aria-hidden="true" className="h-4 w-4 shrink-0" />
                  <span className="inline-flex items-center gap-1">
                    Read the guide
                    <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
                  </span>
                </Link>
              </div>

              <div className="flex items-center gap-2">
                {/* Select Connection Dropdown */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setConnectionDropdownOpen((prev) => !prev)}
                    className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 shadow-xs hover:bg-gray-50"
                  >
                    {activeConnection && (
                      <span className="size-2 rounded-full bg-emerald-500" aria-hidden="true" />
                    )}
                    <span className="max-w-[140px] truncate sm:max-w-[160px]">
                      {activeConnection ? activeConnection.accountLabel : 'Select Connection'}
                    </span>
                    <ChevronDown className="size-4 text-gray-400" />
                  </button>

                  {connectionDropdownOpen && (
                    <div className="absolute right-0 z-20 mt-1.5 w-64 max-w-[calc(100vw-2.5rem)] rounded-xl border border-gray-200 bg-white py-1.5 shadow-lg">
                      {activeConnection ? (
                        <>
                          <div className="px-3 py-2 text-xs text-gray-500 border-b border-gray-100">
                            <p className="font-medium text-gray-900 truncate">
                              {activeConnection.accountLabel}
                            </p>
                            <p className="text-emerald-600 mt-0.5">Connected</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleConnectProvider(activeExternalSource)}
                            className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-50"
                          >
                            <Plus className="size-4 text-gray-500" />
                            Switch / Reconnect Account
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDisconnectProvider(activeExternalSource)}
                            className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                          >
                            <X className="size-4" />
                            Disconnect Account
                          </button>
                        </>
                      ) : (
                        <>
                          <p className="px-3 py-2 text-xs text-gray-500">
                            No active {providerDisplayLabel(activeExternalSource)} connection.
                          </p>
                          <button
                            type="button"
                            onClick={() => handleConnectProvider(activeExternalSource)}
                            className="flex w-full items-center gap-2 border-t border-gray-100 px-3 py-2 text-left text-sm font-medium text-blue-600 hover:bg-blue-50"
                          >
                            <Plus className="size-4" />
                            Connect Account
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>

                {/* Settings Button */}
                <button
                  type="button"
                  onClick={() => setSettingsPanelOpen((prev) => !prev)}
                  title="Connection settings"
                  className={`rounded-lg border p-1.5 transition-colors ${
                    settingsPanelOpen
                      ? 'border-blue-500 bg-blue-50 text-blue-600'
                      : 'border-gray-300 bg-white text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                >
                  <span className="sr-only">Connection Settings</span>
                  <Settings className="size-4" />
                </button>

                {/* Close Modal */}
                <button
                  type="button"
                  onClick={handleClose}
                  className="text-gray-600 transition-all duration-150 rounded-lg p-1.5 hover:bg-gray-100 hover:text-gray-950"
                >
                  <span className="sr-only">Close Modal</span>
                  <X aria-hidden="true" className="size-5" />
                </button>
              </div>
            </div>
          </div>

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto border-y border-gray-200 p-4 sm:p-6">
            {settingsPanelOpen && (
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="font-medium text-gray-900">
                      {providerDisplayLabel(activeExternalSource)} Connection Settings
                    </p>
                    <p className="text-xs text-gray-600 mt-0.5">
                      {activeConnection
                        ? `Currently authenticated as ${activeConnection.accountLabel} (session token kept in memory only).`
                        : `Connect your ${providerDisplayLabel(activeExternalSource)} account using secure OAuth to browse and import documents.`}
                    </p>
                  </div>
                  {activeConnection && (
                    <button
                      type="button"
                      onClick={() => handleDisconnectProvider(activeExternalSource)}
                      className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                    >
                      Disconnect
                    </button>
                  )}
                </div>
              </div>
            )}

            {providerError && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                <AlertCircle className="size-4 shrink-0 mt-0.5" />
                <span>{providerError}</span>
              </div>
            )}

            {!activeConnection ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-200 bg-gray-50/40 px-6 py-12 text-center">
                <div className="mb-4">{renderProviderLogo(activeExternalSource, 'size-10')}</div>
                <h4 className="text-base font-semibold text-gray-900">No account connected!</h4>
                <p className="mt-1.5 max-w-md text-sm text-gray-600">
                  Please click on the button below to connect your account and start adding your files.
                </p>

                <div className="mt-6">
                  <button
                    type="button"
                    disabled={connectingProvider}
                    onClick={() => handleConnectProvider(activeExternalSource)}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {connectingProvider ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Plus className="size-4" />
                    )}
                    <span>{connectingProvider ? 'Connecting...' : 'Connect Account'}</span>
                  </button>
                </div>

                {missingConfig && (
                  <div className="mt-6 w-full max-w-lg rounded-xl border border-amber-200 bg-amber-50 p-4 text-left text-xs text-amber-900">
                    <p className="font-semibold text-sm text-amber-950">
                      {missingConfig.label} OAuth credentials required
                    </p>
                    <p className="mt-1 text-amber-800">
                      To connect {missingConfig.label} in this environment, configure these environment variables in Settings → Secrets and register the callback URL in your {missingConfig.label} developer app:
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {missingConfig.requiredEnvVars.map((envVar) => (
                        <code
                          key={envVar}
                          className="rounded bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-950 ring-1 ring-amber-200"
                        >
                          {envVar}
                        </code>
                      ))}
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5 ring-1 ring-amber-200">
                      <code className="truncate font-mono text-[11px] text-gray-800">
                        {missingConfig.callbackUrl}
                      </code>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(missingConfig.callbackUrl);
                          setCopiedCallback(true);
                          setTimeout(() => setCopiedCallback(false), 1800);
                        }}
                        className="inline-flex shrink-0 items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium text-blue-600 hover:bg-blue-50"
                      >
                        {copiedCallback ? <Check className="size-3" /> : <Copy className="size-3" />}
                        {copiedCallback ? 'Copied' : 'Copy URI'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-3">
                  {activeExternalSource === 'github' && githubSelectedRepo && (
                    <button
                      type="button"
                      onClick={() => {
                        setGithubSelectedRepo(null);
                        setSelectedItemIds([]);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-2.5 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
                    >
                      <ChevronLeft className="size-3.5" />
                      All Repos
                    </button>
                  )}

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      fetchProviderItems(
                        activeExternalSource,
                        activeConnection.token,
                        itemSearchQuery,
                        githubSelectedRepo
                      );
                    }}
                    className="relative flex-1"
                  >
                    <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-gray-400" />
                    <input
                      type="text"
                      value={itemSearchQuery}
                      onChange={(e) => setItemSearchQuery(e.target.value)}
                      placeholder={
                        activeExternalSource === 'github' && !githubSelectedRepo
                          ? 'Filter repositories...'
                          : `Search ${providerDisplayLabel(activeExternalSource)} files...`
                      }
                      className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </form>

                  <button
                    type="button"
                    disabled={loadingItems}
                    onClick={() =>
                      fetchProviderItems(
                        activeExternalSource,
                        activeConnection.token,
                        itemSearchQuery,
                        githubSelectedRepo
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                  >
                    <RefreshCw className={`size-4 ${loadingItems ? 'animate-spin' : ''}`} />
                    Refresh
                  </button>
                </div>

                {loadingItems ? (
                  <div className="flex flex-col items-center justify-center py-12 text-sm text-gray-500">
                    <Loader2 className="size-6 animate-spin text-blue-600 mb-2" />
                    Loading items from {providerDisplayLabel(activeExternalSource)}...
                  </div>
                ) : providerItems.length === 0 ? (
                  <div className="rounded-xl border border-gray-200 bg-gray-50 p-8 text-center text-sm text-gray-600">
                    No readable files found in {providerDisplayLabel(activeExternalSource)}.
                  </div>
                ) : (
                  <ul className="divide-y divide-gray-200 rounded-xl border border-gray-200 bg-white">
                    {providerItems.map((item) => {
                      const isRepoItem = item.extra?.isRepo === 'true';
                      const isSelected = selectedItemIds.includes(item.id);
                      if (isRepoItem) {
                        return (
                          <li key={item.id}>
                            <button
                              type="button"
                              onClick={() => {
                                setGithubSelectedRepo(item.extra?.repo || item.name);
                                setSelectedItemIds([]);
                                setItemSearchQuery('');
                              }}
                              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-gray-50"
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <FolderGit2 className="size-4 shrink-0 text-gray-600" />
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-medium text-gray-900">
                                    {item.name}
                                  </p>
                                  <p className="text-xs text-gray-500">{item.subtitle}</p>
                                </div>
                              </div>
                              <ChevronRight className="size-4 text-gray-400" />
                            </button>
                          </li>
                        );
                      }

                      return (
                        <li key={item.id}>
                          <label className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3 hover:bg-gray-50">
                            <div className="flex min-w-0 items-center gap-3">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() =>
                                  setSelectedItemIds((prev) =>
                                    prev.includes(item.id)
                                      ? prev.filter((id) => id !== item.id)
                                      : [...prev, item.id]
                                  )
                                }
                                className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                              />
                              <FileText className="size-4 shrink-0 text-blue-500" />
                              <div className="min-w-0">
                                <p className="truncate text-sm font-medium text-gray-900">
                                  {item.name}
                                </p>
                                <p className="truncate text-xs text-gray-500">
                                  {item.subtitle}
                                  {item.sizeBytes ? ` · ${formatBytes(item.sizeBytes)}` : ''}
                                </p>
                              </div>
                            </div>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}
          </div>

          {activeConnection && (
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 bg-gray-50 px-4 py-4 sm:gap-6 sm:px-6">
              <p className="text-xs text-gray-500">
                {selectedItemIds.length} {selectedItemIds.length === 1 ? 'file' : 'files'} selected
              </p>
              <button
                type="button"
                disabled={selectedItemIds.length === 0 || importingItems}
                onClick={handleImportSelected}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {importingItems && <Loader2 className="size-4 animate-spin" />}
                {importingItems ? 'Importing Files...' : 'Import Selected Files'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
