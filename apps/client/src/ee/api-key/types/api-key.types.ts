export type ApiKeyScope = "read" | "write";

export interface IApiKey {
  id: string;
  name: string;
  prefix: string;
  scope: ApiKeyScope;
  creatorId: string;
  creatorName: string | null;
  expiresAt: string | null;
  lastUsedAt: string | null;
  createdAt: string;
}

export interface ICreatedApiKey
  extends Omit<IApiKey, "creatorId" | "creatorName" | "lastUsedAt"> {
  /** Solo se devuelve al crear; después únicamente existe su hash. */
  key: string;
}

export interface ICreateApiKeyRequest {
  name: string;
  scope?: ApiKeyScope;
  expiresInDays?: number;
}
