/** Internal type. DO NOT USE DIRECTLY. */
type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
/** Internal type. DO NOT USE DIRECTLY. */
export type Incremental<T> =
  T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
import type { TypedDocumentNode as DocumentNode } from '@graphql-typed-document-node/core';
export type AuthMode = 'BASIC_AUTH' | 'NONE' | 'SIMPLE_LOGIN' | 'UI_LOGIN';

export type CbzMediaType = 'COMPATIBLE' | 'LEGACY' | 'MODERN';

export type ContentWarning = 'MIXED' | 'NSFW' | 'SAFE';

export type DatabaseType = 'H2' | 'POSTGRESQL';

export type IncludeOrExclude = 'EXCLUDE' | 'INCLUDE' | 'UNSET';

export type KoreaderSyncChecksumMethod = 'BINARY' | 'FILENAME';

export type KoreaderSyncConflictStrategy = 'DISABLED' | 'KEEP_LOCAL' | 'KEEP_REMOTE' | 'PROMPT';

export type PartialSettingsTypeInput = {
  authMode?: AuthMode | null | undefined;
  authPassword?: string | null | undefined;
  authUsername?: string | null | undefined;
  autoBackupIncludeCategories?: boolean | null | undefined;
  autoBackupIncludeChapters?: boolean | null | undefined;
  autoBackupIncludeClientData?: boolean | null | undefined;
  autoBackupIncludeHistory?: boolean | null | undefined;
  autoBackupIncludeManga?: boolean | null | undefined;
  autoBackupIncludeServerSettings?: boolean | null | undefined;
  autoBackupIncludeTracking?: boolean | null | undefined;
  autoDownloadIgnoreReUploads?: boolean | null | undefined;
  autoDownloadNewChapters?: boolean | null | undefined;
  autoDownloadNewChaptersLimit?: number | null | undefined;
  backupInterval?: number | null | undefined;
  backupPath?: string | null | undefined;
  backupTTL?: number | null | undefined;
  backupTime?: string | null | undefined;
  databasePassword?: string | null | undefined;
  databaseType?: DatabaseType | null | undefined;
  databaseUrl?: string | null | undefined;
  databaseUsername?: string | null | undefined;
  debugLogsEnabled?: boolean | null | undefined;
  downloadAsCbz?: boolean | null | undefined;
  downloadConversions?: Array<SettingsDownloadConversionTypeInput> | null | undefined;
  downloadsPath?: string | null | undefined;
  electronPath?: string | null | undefined;
  excludeCompleted?: boolean | null | undefined;
  excludeEntryWithUnreadChapters?: boolean | null | undefined;
  excludeNotStarted?: boolean | null | undefined;
  excludeUnreadChapters?: boolean | null | undefined;
  flareSolverrAsResponseFallback?: boolean | null | undefined;
  flareSolverrEnabled?: boolean | null | undefined;
  flareSolverrSessionName?: string | null | undefined;
  flareSolverrSessionTtl?: number | null | undefined;
  flareSolverrTimeout?: number | null | undefined;
  flareSolverrUrl?: string | null | undefined;
  globalUpdateInterval?: number | null | undefined;
  initialOpenInBrowserEnabled?: boolean | null | undefined;
  ip?: string | null | undefined;
  jwtAudience?: string | null | undefined;
  jwtRefreshExpiry?: string | null | undefined;
  jwtTokenExpiry?: string | null | undefined;
  kcefEnabled?: boolean | null | undefined;
  koreaderSyncChecksumMethod?: KoreaderSyncChecksumMethod | null | undefined;
  koreaderSyncPercentageTolerance?: number | null | undefined;
  koreaderSyncStrategyBackward?: KoreaderSyncConflictStrategy | null | undefined;
  koreaderSyncStrategyForward?: KoreaderSyncConflictStrategy | null | undefined;
  localSourcePath?: string | null | undefined;
  maxLogFileSize?: string | null | undefined;
  maxLogFiles?: number | null | undefined;
  maxLogFolderSize?: string | null | undefined;
  maxSourcesInParallel?: number | null | undefined;
  opdsCbzMimetype?: CbzMediaType | null | undefined;
  opdsChapterSortOrder?: SortOrder | null | undefined;
  opdsEnablePageReadProgress?: boolean | null | undefined;
  opdsItemsPerPage?: number | null | undefined;
  opdsMarkAsReadOnDownload?: boolean | null | undefined;
  opdsShowOnlyDownloadedChapters?: boolean | null | undefined;
  opdsShowOnlyUnreadChapters?: boolean | null | undefined;
  opdsSkipChapterMetadataFeed?: boolean | null | undefined;
  opdsUseBinaryFileSizes?: boolean | null | undefined;
  port?: number | null | undefined;
  serveConversions?: Array<SettingsDownloadConversionTypeInput> | null | undefined;
  socksProxyEnabled?: boolean | null | undefined;
  socksProxyHost?: string | null | undefined;
  socksProxyPassword?: string | null | undefined;
  socksProxyPort?: string | null | undefined;
  socksProxyUsername?: string | null | undefined;
  socksProxyVersion?: number | null | undefined;
  syncDataCategories?: boolean | null | undefined;
  syncDataChapters?: boolean | null | undefined;
  syncDataHistory?: boolean | null | undefined;
  syncDataManga?: boolean | null | undefined;
  syncDataTracking?: boolean | null | undefined;
  syncInterval?: string | null | undefined;
  syncYomiApiKey?: string | null | undefined;
  syncYomiEnabled?: boolean | null | undefined;
  syncYomiHost?: string | null | undefined;
  systemTrayEnabled?: boolean | null | undefined;
  updateMangas?: boolean | null | undefined;
  useHikariConnectionPool?: boolean | null | undefined;
  webUIChannel?: WebUiChannel | null | undefined;
  webUIFlavor?: WebUiFlavor | null | undefined;
  webUIInterface?: WebUiInterface | null | undefined;
  webUIUpdateCheckInterval?: number | null | undefined;
};

export type SettingsDownloadConversionHeaderTypeInput = {
  name: string;
  value: string;
};

export type SettingsDownloadConversionTypeInput = {
  callTimeout?: string | null | undefined;
  compressionLevel?: number | null | undefined;
  connectTimeout?: string | null | undefined;
  headers?: Array<SettingsDownloadConversionHeaderTypeInput> | null | undefined;
  mimeType: string;
  target: string;
};

export type SortOrder =
  'ASC' | 'ASC_NULLS_FIRST' | 'ASC_NULLS_LAST' | 'DESC' | 'DESC_NULLS_FIRST' | 'DESC_NULLS_LAST';

export type SourceMetaTypeInput = {
  key: string;
  sourceId: string;
  value: string;
};

export type UpdateExtensionPatchInput = {
  install?: boolean | null | undefined;
  uninstall?: boolean | null | undefined;
  update?: boolean | null | undefined;
};

export type WebUiChannel = 'BUNDLED' | 'PREVIEW' | 'STABLE';

export type WebUiFlavor = 'CUSTOM' | 'VUI' | 'WEBUI';

export type WebUiInterface = 'BROWSER' | 'ELECTRON';

export type NihonServerInfoQueryVariables = Exact<{ [key: string]: never }>;

export type NihonServerInfoQuery = {
  aboutServer: {
    name: string;
    version: string;
    buildType: string;
    buildTime: string;
    github: string;
  };
};

export type NihonInstalledExtensionsQueryVariables = Exact<{ [key: string]: never }>;

export type NihonInstalledExtensionsQuery = {
  extensions: {
    totalCount: number;
    nodes: Array<{
      pkgName: string;
      name: string;
      lang: string;
      versionName: string;
      versionCodeLong: string;
      hasUpdate: boolean;
      contentWarning: ContentWarning;
      storeIndexUrl: string | null;
    }>;
  };
};

export type NihonExtensionFieldsFragment = {
  pkgName: string;
  name: string;
  lang: string;
  versionName: string;
  versionCodeLong: string;
  hasUpdate: boolean;
  isInstalled: boolean;
  isObsolete: boolean;
  iconUrl: string;
  contentWarning: ContentWarning;
  storeIndexUrl: string | null;
};

export type NihonExtensionCatalogQueryVariables = Exact<{ [key: string]: never }>;

export type NihonExtensionCatalogQuery = {
  extensions: {
    nodes: Array<{
      pkgName: string;
      name: string;
      lang: string;
      versionName: string;
      versionCodeLong: string;
      hasUpdate: boolean;
      isInstalled: boolean;
      isObsolete: boolean;
      iconUrl: string;
      contentWarning: ContentWarning;
      storeIndexUrl: string | null;
    }>;
  };
};

export type NihonFetchExtensionsMutationVariables = Exact<{ [key: string]: never }>;

export type NihonFetchExtensionsMutation = {
  fetchExtensions: {
    extensions: Array<{
      pkgName: string;
      name: string;
      lang: string;
      versionName: string;
      versionCodeLong: string;
      hasUpdate: boolean;
      isInstalled: boolean;
      isObsolete: boolean;
      iconUrl: string;
      contentWarning: ContentWarning;
      storeIndexUrl: string | null;
    }>;
  } | null;
};

export type NihonUpdateExtensionMutationVariables = Exact<{
  id: string;
  patch: UpdateExtensionPatchInput;
}>;

export type NihonUpdateExtensionMutation = {
  updateExtension: {
    extension: {
      pkgName: string;
      name: string;
      lang: string;
      versionName: string;
      versionCodeLong: string;
      hasUpdate: boolean;
      isInstalled: boolean;
      isObsolete: boolean;
      iconUrl: string;
      contentWarning: ContentWarning;
      storeIndexUrl: string | null;
    } | null;
  } | null;
};

export type NihonUpdateExtensionsMutationVariables = Exact<{
  ids: Array<string> | string;
  patch: UpdateExtensionPatchInput;
}>;

export type NihonUpdateExtensionsMutation = {
  updateExtensions: {
    extensions: Array<{
      pkgName: string;
      name: string;
      lang: string;
      versionName: string;
      versionCodeLong: string;
      hasUpdate: boolean;
      isInstalled: boolean;
      isObsolete: boolean;
      iconUrl: string;
      contentWarning: ContentWarning;
      storeIndexUrl: string | null;
    }>;
  } | null;
};

export type NihonSourcesQueryVariables = Exact<{ [key: string]: never }>;

export type NihonSourcesQuery = {
  sources: {
    totalCount: number;
    nodes: Array<{
      id: string;
      name: string;
      displayName: string;
      lang: string;
      contentWarning: ContentWarning;
      supportsLatest: boolean;
      isConfigurable: boolean;
    }>;
  };
};

export type NihonSourceFieldsFragment = {
  id: string;
  name: string;
  displayName: string;
  lang: string;
  iconUrl: string;
  contentWarning: ContentWarning;
  supportsLatest: boolean;
  isConfigurable: boolean;
  extension: { pkgName: string; name: string };
  meta: Array<{ sourceId: string; key: string; value: string }>;
};

export type NihonSourcesDetailedQueryVariables = Exact<{ [key: string]: never }>;

export type NihonSourcesDetailedQuery = {
  sources: {
    nodes: Array<{
      id: string;
      name: string;
      displayName: string;
      lang: string;
      iconUrl: string;
      contentWarning: ContentWarning;
      supportsLatest: boolean;
      isConfigurable: boolean;
      extension: { pkgName: string; name: string };
      meta: Array<{ sourceId: string; key: string; value: string }>;
    }>;
  };
};

export type NihonSetSourceMetaMutationVariables = Exact<{
  meta: SourceMetaTypeInput;
}>;

export type NihonSetSourceMetaMutation = {
  setSourceMeta: { meta: { sourceId: string; key: string; value: string } } | null;
};

export type NihonServerSettingsFragment = {
  ip: string;
  port: number;
  webUIInterface: WebUiInterface;
  webUIFlavor: WebUiFlavor;
  webUIChannel: WebUiChannel;
  webUIUpdateCheckInterval: number;
  initialOpenInBrowserEnabled: boolean;
  systemTrayEnabled: boolean;
  kcefEnabled: boolean;
  downloadsPath: string;
  downloadAsCbz: boolean;
  autoDownloadNewChapters: boolean;
  autoDownloadNewChaptersLimit: number;
  globalUpdateInterval: number;
  maxSourcesInParallel: number;
  backupPath: string;
  backupInterval: number;
  backupTime: string;
  backupTTL: number;
  debugLogsEnabled: boolean;
};

export type NihonSettingsQueryVariables = Exact<{ [key: string]: never }>;

export type NihonSettingsQuery = {
  settings: {
    ip: string;
    port: number;
    webUIInterface: WebUiInterface;
    webUIFlavor: WebUiFlavor;
    webUIChannel: WebUiChannel;
    webUIUpdateCheckInterval: number;
    initialOpenInBrowserEnabled: boolean;
    systemTrayEnabled: boolean;
    kcefEnabled: boolean;
    downloadsPath: string;
    downloadAsCbz: boolean;
    autoDownloadNewChapters: boolean;
    autoDownloadNewChaptersLimit: number;
    globalUpdateInterval: number;
    maxSourcesInParallel: number;
    backupPath: string;
    backupInterval: number;
    backupTime: string;
    backupTTL: number;
    debugLogsEnabled: boolean;
  };
};

export type NihonSetSettingsMutationVariables = Exact<{
  settings: PartialSettingsTypeInput;
}>;

export type NihonSetSettingsMutation = {
  setSettings: {
    settings: {
      ip: string;
      port: number;
      webUIInterface: WebUiInterface;
      webUIFlavor: WebUiFlavor;
      webUIChannel: WebUiChannel;
      webUIUpdateCheckInterval: number;
      initialOpenInBrowserEnabled: boolean;
      systemTrayEnabled: boolean;
      kcefEnabled: boolean;
      downloadsPath: string;
      downloadAsCbz: boolean;
      autoDownloadNewChapters: boolean;
      autoDownloadNewChaptersLimit: number;
      globalUpdateInterval: number;
      maxSourcesInParallel: number;
      backupPath: string;
      backupInterval: number;
      backupTime: string;
      backupTTL: number;
      debugLogsEnabled: boolean;
    };
  };
};

export type NihonCategoriesQueryVariables = Exact<{ [key: string]: never }>;

export type NihonCategoriesQuery = {
  categories: {
    totalCount: number;
    nodes: Array<{
      id: number;
      name: string;
      order: number;
      isDefaultCategory: boolean;
      includeInDownload: IncludeOrExclude;
      includeInUpdate: IncludeOrExclude;
    }>;
  };
};

export type NihonExtensionStoreFieldsFragment = {
  indexUrl: string;
  name: string;
  isLegacy: boolean;
  extensionListUrl: string | null;
  badgeLabel: string;
  contactWebsite: string;
  signingKey: string;
};

export type NihonExtensionStoresQueryVariables = Exact<{ [key: string]: never }>;

export type NihonExtensionStoresQuery = {
  extensionStores: {
    totalCount: number;
    nodes: Array<{
      indexUrl: string;
      name: string;
      isLegacy: boolean;
      extensionListUrl: string | null;
      badgeLabel: string;
      contactWebsite: string;
      signingKey: string;
    }>;
  };
};

export type NihonAddExtensionStoreMutationVariables = Exact<{
  indexUrl: string;
}>;

export type NihonAddExtensionStoreMutation = {
  addExtensionStore: {
    extensionStore: {
      indexUrl: string;
      name: string;
      isLegacy: boolean;
      extensionListUrl: string | null;
      badgeLabel: string;
      contactWebsite: string;
      signingKey: string;
    };
  } | null;
};

export type NihonRemoveExtensionStoreMutationVariables = Exact<{
  indexUrl: string;
}>;

export type NihonRemoveExtensionStoreMutation = {
  removeExtensionStore: { extensionStore: { indexUrl: string } | null } | null;
};

export type NihonServerSummaryQueryVariables = Exact<{ [key: string]: never }>;

export type NihonServerSummaryQuery = {
  aboutServer: { name: string; version: string };
  extensions: { totalCount: number };
  sources: { totalCount: number };
  categories: { totalCount: number };
  extensionStores: { nodes: Array<{ indexUrl: string }> };
};

export const NihonExtensionFieldsFragmentDoc = {
  kind: 'Document',
  definitions: [
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonExtensionFields' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'ExtensionType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'pkgName' } },
          { kind: 'Field', name: { kind: 'Name', value: 'name' } },
          { kind: 'Field', name: { kind: 'Name', value: 'lang' } },
          { kind: 'Field', name: { kind: 'Name', value: 'versionName' } },
          { kind: 'Field', name: { kind: 'Name', value: 'versionCodeLong' } },
          { kind: 'Field', name: { kind: 'Name', value: 'hasUpdate' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isInstalled' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isObsolete' } },
          { kind: 'Field', name: { kind: 'Name', value: 'iconUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'contentWarning' } },
          { kind: 'Field', name: { kind: 'Name', value: 'storeIndexUrl' } },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonExtensionFieldsFragment, unknown>;
export const NihonSourceFieldsFragmentDoc = {
  kind: 'Document',
  definitions: [
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonSourceFields' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'SourceType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'id' } },
          { kind: 'Field', name: { kind: 'Name', value: 'name' } },
          { kind: 'Field', name: { kind: 'Name', value: 'displayName' } },
          { kind: 'Field', name: { kind: 'Name', value: 'lang' } },
          { kind: 'Field', name: { kind: 'Name', value: 'iconUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'contentWarning' } },
          { kind: 'Field', name: { kind: 'Name', value: 'supportsLatest' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isConfigurable' } },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'extension' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'pkgName' } },
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'meta' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'sourceId' } },
                { kind: 'Field', name: { kind: 'Name', value: 'key' } },
                { kind: 'Field', name: { kind: 'Name', value: 'value' } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonSourceFieldsFragment, unknown>;
export const NihonServerSettingsFragmentDoc = {
  kind: 'Document',
  definitions: [
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonServerSettings' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'SettingsType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'ip' } },
          { kind: 'Field', name: { kind: 'Name', value: 'port' } },
          { kind: 'Field', name: { kind: 'Name', value: 'webUIInterface' } },
          { kind: 'Field', name: { kind: 'Name', value: 'webUIFlavor' } },
          { kind: 'Field', name: { kind: 'Name', value: 'webUIChannel' } },
          { kind: 'Field', name: { kind: 'Name', value: 'webUIUpdateCheckInterval' } },
          { kind: 'Field', name: { kind: 'Name', value: 'initialOpenInBrowserEnabled' } },
          { kind: 'Field', name: { kind: 'Name', value: 'systemTrayEnabled' } },
          { kind: 'Field', name: { kind: 'Name', value: 'kcefEnabled' } },
          { kind: 'Field', name: { kind: 'Name', value: 'downloadsPath' } },
          { kind: 'Field', name: { kind: 'Name', value: 'downloadAsCbz' } },
          { kind: 'Field', name: { kind: 'Name', value: 'autoDownloadNewChapters' } },
          { kind: 'Field', name: { kind: 'Name', value: 'autoDownloadNewChaptersLimit' } },
          { kind: 'Field', name: { kind: 'Name', value: 'globalUpdateInterval' } },
          { kind: 'Field', name: { kind: 'Name', value: 'maxSourcesInParallel' } },
          { kind: 'Field', name: { kind: 'Name', value: 'backupPath' } },
          { kind: 'Field', name: { kind: 'Name', value: 'backupInterval' } },
          { kind: 'Field', name: { kind: 'Name', value: 'backupTime' } },
          { kind: 'Field', name: { kind: 'Name', value: 'backupTTL' } },
          { kind: 'Field', name: { kind: 'Name', value: 'debugLogsEnabled' } },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonServerSettingsFragment, unknown>;
export const NihonExtensionStoreFieldsFragmentDoc = {
  kind: 'Document',
  definitions: [
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonExtensionStoreFields' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'ExtensionStoreType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'indexUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'name' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isLegacy' } },
          { kind: 'Field', name: { kind: 'Name', value: 'extensionListUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'badgeLabel' } },
          { kind: 'Field', name: { kind: 'Name', value: 'contactWebsite' } },
          { kind: 'Field', name: { kind: 'Name', value: 'signingKey' } },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonExtensionStoreFieldsFragment, unknown>;
export const NihonServerInfoDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'NihonServerInfo' },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'aboutServer' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                { kind: 'Field', name: { kind: 'Name', value: 'version' } },
                { kind: 'Field', name: { kind: 'Name', value: 'buildType' } },
                { kind: 'Field', name: { kind: 'Name', value: 'buildTime' } },
                { kind: 'Field', name: { kind: 'Name', value: 'github' } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonServerInfoQuery, NihonServerInfoQueryVariables>;
export const NihonInstalledExtensionsDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'NihonInstalledExtensions' },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'extensions' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'condition' },
                value: {
                  kind: 'ObjectValue',
                  fields: [
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'isInstalled' },
                      value: { kind: 'BooleanValue', value: true },
                    },
                  ],
                },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'totalCount' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'nodes' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'pkgName' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'lang' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'versionName' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'versionCodeLong' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'hasUpdate' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'contentWarning' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'storeIndexUrl' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonInstalledExtensionsQuery, NihonInstalledExtensionsQueryVariables>;
export const NihonExtensionCatalogDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'NihonExtensionCatalog' },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'extensions' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'nodes' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonExtensionFields' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonExtensionFields' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'ExtensionType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'pkgName' } },
          { kind: 'Field', name: { kind: 'Name', value: 'name' } },
          { kind: 'Field', name: { kind: 'Name', value: 'lang' } },
          { kind: 'Field', name: { kind: 'Name', value: 'versionName' } },
          { kind: 'Field', name: { kind: 'Name', value: 'versionCodeLong' } },
          { kind: 'Field', name: { kind: 'Name', value: 'hasUpdate' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isInstalled' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isObsolete' } },
          { kind: 'Field', name: { kind: 'Name', value: 'iconUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'contentWarning' } },
          { kind: 'Field', name: { kind: 'Name', value: 'storeIndexUrl' } },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonExtensionCatalogQuery, NihonExtensionCatalogQueryVariables>;
export const NihonFetchExtensionsDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'NihonFetchExtensions' },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'fetchExtensions' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: { kind: 'ObjectValue', fields: [] },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'extensions' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonExtensionFields' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonExtensionFields' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'ExtensionType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'pkgName' } },
          { kind: 'Field', name: { kind: 'Name', value: 'name' } },
          { kind: 'Field', name: { kind: 'Name', value: 'lang' } },
          { kind: 'Field', name: { kind: 'Name', value: 'versionName' } },
          { kind: 'Field', name: { kind: 'Name', value: 'versionCodeLong' } },
          { kind: 'Field', name: { kind: 'Name', value: 'hasUpdate' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isInstalled' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isObsolete' } },
          { kind: 'Field', name: { kind: 'Name', value: 'iconUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'contentWarning' } },
          { kind: 'Field', name: { kind: 'Name', value: 'storeIndexUrl' } },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonFetchExtensionsMutation, NihonFetchExtensionsMutationVariables>;
export const NihonUpdateExtensionDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'NihonUpdateExtension' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'String' } },
          },
        },
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'patch' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'UpdateExtensionPatchInput' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'updateExtension' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: {
                  kind: 'ObjectValue',
                  fields: [
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'id' },
                      value: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
                    },
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'patch' },
                      value: { kind: 'Variable', name: { kind: 'Name', value: 'patch' } },
                    },
                  ],
                },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'extension' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonExtensionFields' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonExtensionFields' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'ExtensionType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'pkgName' } },
          { kind: 'Field', name: { kind: 'Name', value: 'name' } },
          { kind: 'Field', name: { kind: 'Name', value: 'lang' } },
          { kind: 'Field', name: { kind: 'Name', value: 'versionName' } },
          { kind: 'Field', name: { kind: 'Name', value: 'versionCodeLong' } },
          { kind: 'Field', name: { kind: 'Name', value: 'hasUpdate' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isInstalled' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isObsolete' } },
          { kind: 'Field', name: { kind: 'Name', value: 'iconUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'contentWarning' } },
          { kind: 'Field', name: { kind: 'Name', value: 'storeIndexUrl' } },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonUpdateExtensionMutation, NihonUpdateExtensionMutationVariables>;
export const NihonUpdateExtensionsDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'NihonUpdateExtensions' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'ids' } },
          type: {
            kind: 'NonNullType',
            type: {
              kind: 'ListType',
              type: {
                kind: 'NonNullType',
                type: { kind: 'NamedType', name: { kind: 'Name', value: 'String' } },
              },
            },
          },
        },
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'patch' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'UpdateExtensionPatchInput' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'updateExtensions' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: {
                  kind: 'ObjectValue',
                  fields: [
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'ids' },
                      value: { kind: 'Variable', name: { kind: 'Name', value: 'ids' } },
                    },
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'patch' },
                      value: { kind: 'Variable', name: { kind: 'Name', value: 'patch' } },
                    },
                  ],
                },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'extensions' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonExtensionFields' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonExtensionFields' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'ExtensionType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'pkgName' } },
          { kind: 'Field', name: { kind: 'Name', value: 'name' } },
          { kind: 'Field', name: { kind: 'Name', value: 'lang' } },
          { kind: 'Field', name: { kind: 'Name', value: 'versionName' } },
          { kind: 'Field', name: { kind: 'Name', value: 'versionCodeLong' } },
          { kind: 'Field', name: { kind: 'Name', value: 'hasUpdate' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isInstalled' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isObsolete' } },
          { kind: 'Field', name: { kind: 'Name', value: 'iconUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'contentWarning' } },
          { kind: 'Field', name: { kind: 'Name', value: 'storeIndexUrl' } },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonUpdateExtensionsMutation, NihonUpdateExtensionsMutationVariables>;
export const NihonSourcesDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'NihonSources' },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'sources' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'totalCount' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'nodes' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'displayName' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'lang' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'contentWarning' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'supportsLatest' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'isConfigurable' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonSourcesQuery, NihonSourcesQueryVariables>;
export const NihonSourcesDetailedDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'NihonSourcesDetailed' },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'sources' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'nodes' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonSourceFields' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonSourceFields' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'SourceType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'id' } },
          { kind: 'Field', name: { kind: 'Name', value: 'name' } },
          { kind: 'Field', name: { kind: 'Name', value: 'displayName' } },
          { kind: 'Field', name: { kind: 'Name', value: 'lang' } },
          { kind: 'Field', name: { kind: 'Name', value: 'iconUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'contentWarning' } },
          { kind: 'Field', name: { kind: 'Name', value: 'supportsLatest' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isConfigurable' } },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'extension' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'pkgName' } },
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'meta' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'sourceId' } },
                { kind: 'Field', name: { kind: 'Name', value: 'key' } },
                { kind: 'Field', name: { kind: 'Name', value: 'value' } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonSourcesDetailedQuery, NihonSourcesDetailedQueryVariables>;
export const NihonSetSourceMetaDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'NihonSetSourceMeta' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'meta' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'SourceMetaTypeInput' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'setSourceMeta' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: {
                  kind: 'ObjectValue',
                  fields: [
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'meta' },
                      value: { kind: 'Variable', name: { kind: 'Name', value: 'meta' } },
                    },
                  ],
                },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'meta' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'sourceId' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'key' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'value' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonSetSourceMetaMutation, NihonSetSourceMetaMutationVariables>;
export const NihonSettingsDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'NihonSettings' },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'settings' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonServerSettings' } },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonServerSettings' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'SettingsType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'ip' } },
          { kind: 'Field', name: { kind: 'Name', value: 'port' } },
          { kind: 'Field', name: { kind: 'Name', value: 'webUIInterface' } },
          { kind: 'Field', name: { kind: 'Name', value: 'webUIFlavor' } },
          { kind: 'Field', name: { kind: 'Name', value: 'webUIChannel' } },
          { kind: 'Field', name: { kind: 'Name', value: 'webUIUpdateCheckInterval' } },
          { kind: 'Field', name: { kind: 'Name', value: 'initialOpenInBrowserEnabled' } },
          { kind: 'Field', name: { kind: 'Name', value: 'systemTrayEnabled' } },
          { kind: 'Field', name: { kind: 'Name', value: 'kcefEnabled' } },
          { kind: 'Field', name: { kind: 'Name', value: 'downloadsPath' } },
          { kind: 'Field', name: { kind: 'Name', value: 'downloadAsCbz' } },
          { kind: 'Field', name: { kind: 'Name', value: 'autoDownloadNewChapters' } },
          { kind: 'Field', name: { kind: 'Name', value: 'autoDownloadNewChaptersLimit' } },
          { kind: 'Field', name: { kind: 'Name', value: 'globalUpdateInterval' } },
          { kind: 'Field', name: { kind: 'Name', value: 'maxSourcesInParallel' } },
          { kind: 'Field', name: { kind: 'Name', value: 'backupPath' } },
          { kind: 'Field', name: { kind: 'Name', value: 'backupInterval' } },
          { kind: 'Field', name: { kind: 'Name', value: 'backupTime' } },
          { kind: 'Field', name: { kind: 'Name', value: 'backupTTL' } },
          { kind: 'Field', name: { kind: 'Name', value: 'debugLogsEnabled' } },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonSettingsQuery, NihonSettingsQueryVariables>;
export const NihonSetSettingsDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'NihonSetSettings' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'settings' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'PartialSettingsTypeInput' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'setSettings' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: {
                  kind: 'ObjectValue',
                  fields: [
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'settings' },
                      value: { kind: 'Variable', name: { kind: 'Name', value: 'settings' } },
                    },
                  ],
                },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'settings' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonServerSettings' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonServerSettings' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'SettingsType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'ip' } },
          { kind: 'Field', name: { kind: 'Name', value: 'port' } },
          { kind: 'Field', name: { kind: 'Name', value: 'webUIInterface' } },
          { kind: 'Field', name: { kind: 'Name', value: 'webUIFlavor' } },
          { kind: 'Field', name: { kind: 'Name', value: 'webUIChannel' } },
          { kind: 'Field', name: { kind: 'Name', value: 'webUIUpdateCheckInterval' } },
          { kind: 'Field', name: { kind: 'Name', value: 'initialOpenInBrowserEnabled' } },
          { kind: 'Field', name: { kind: 'Name', value: 'systemTrayEnabled' } },
          { kind: 'Field', name: { kind: 'Name', value: 'kcefEnabled' } },
          { kind: 'Field', name: { kind: 'Name', value: 'downloadsPath' } },
          { kind: 'Field', name: { kind: 'Name', value: 'downloadAsCbz' } },
          { kind: 'Field', name: { kind: 'Name', value: 'autoDownloadNewChapters' } },
          { kind: 'Field', name: { kind: 'Name', value: 'autoDownloadNewChaptersLimit' } },
          { kind: 'Field', name: { kind: 'Name', value: 'globalUpdateInterval' } },
          { kind: 'Field', name: { kind: 'Name', value: 'maxSourcesInParallel' } },
          { kind: 'Field', name: { kind: 'Name', value: 'backupPath' } },
          { kind: 'Field', name: { kind: 'Name', value: 'backupInterval' } },
          { kind: 'Field', name: { kind: 'Name', value: 'backupTime' } },
          { kind: 'Field', name: { kind: 'Name', value: 'backupTTL' } },
          { kind: 'Field', name: { kind: 'Name', value: 'debugLogsEnabled' } },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonSetSettingsMutation, NihonSetSettingsMutationVariables>;
export const NihonCategoriesDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'NihonCategories' },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'categories' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'totalCount' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'nodes' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'order' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'isDefaultCategory' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'includeInDownload' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'includeInUpdate' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonCategoriesQuery, NihonCategoriesQueryVariables>;
export const NihonExtensionStoresDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'NihonExtensionStores' },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'extensionStores' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'totalCount' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'nodes' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonExtensionStoreFields' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonExtensionStoreFields' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'ExtensionStoreType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'indexUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'name' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isLegacy' } },
          { kind: 'Field', name: { kind: 'Name', value: 'extensionListUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'badgeLabel' } },
          { kind: 'Field', name: { kind: 'Name', value: 'contactWebsite' } },
          { kind: 'Field', name: { kind: 'Name', value: 'signingKey' } },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonExtensionStoresQuery, NihonExtensionStoresQueryVariables>;
export const NihonAddExtensionStoreDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'NihonAddExtensionStore' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'indexUrl' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'String' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'addExtensionStore' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: {
                  kind: 'ObjectValue',
                  fields: [
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'indexUrl' },
                      value: { kind: 'Variable', name: { kind: 'Name', value: 'indexUrl' } },
                    },
                  ],
                },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'extensionStore' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonExtensionStoreFields' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonExtensionStoreFields' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'ExtensionStoreType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'indexUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'name' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isLegacy' } },
          { kind: 'Field', name: { kind: 'Name', value: 'extensionListUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'badgeLabel' } },
          { kind: 'Field', name: { kind: 'Name', value: 'contactWebsite' } },
          { kind: 'Field', name: { kind: 'Name', value: 'signingKey' } },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  NihonAddExtensionStoreMutation,
  NihonAddExtensionStoreMutationVariables
>;
export const NihonRemoveExtensionStoreDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'NihonRemoveExtensionStore' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'indexUrl' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'String' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'removeExtensionStore' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: {
                  kind: 'ObjectValue',
                  fields: [
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'indexUrl' },
                      value: { kind: 'Variable', name: { kind: 'Name', value: 'indexUrl' } },
                    },
                  ],
                },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'extensionStore' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [{ kind: 'Field', name: { kind: 'Name', value: 'indexUrl' } }],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  NihonRemoveExtensionStoreMutation,
  NihonRemoveExtensionStoreMutationVariables
>;
export const NihonServerSummaryDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'NihonServerSummary' },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'aboutServer' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                { kind: 'Field', name: { kind: 'Name', value: 'version' } },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'extensions' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'condition' },
                value: {
                  kind: 'ObjectValue',
                  fields: [
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'isInstalled' },
                      value: { kind: 'BooleanValue', value: true },
                    },
                  ],
                },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'totalCount' } }],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'sources' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'totalCount' } }],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'categories' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'totalCount' } }],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'extensionStores' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'nodes' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [{ kind: 'Field', name: { kind: 'Name', value: 'indexUrl' } }],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonServerSummaryQuery, NihonServerSummaryQueryVariables>;
