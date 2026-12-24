import api from "@/lib/api-client";
import {
  ICreateApiKeyRequest,
  IApiKey,
  ICreatedApiKey,
} from "@/ee/api-key/types/api-key.types";

export async function getApiKeys(): Promise<{ items: IApiKey[] }> {
  const req = await api.post("/api-keys/list");
  return req.data;
}

export async function createApiKey(
  data: ICreateApiKeyRequest,
): Promise<ICreatedApiKey> {
  const req = await api.post<ICreatedApiKey>("/api-keys/create", data);
  return req.data;
}

export async function revokeApiKey(data: { apiKeyId: string }): Promise<void> {
  await api.post("/api-keys/revoke", data);
}
