import { useState } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import {
  ActionIcon,
  Alert,
  Badge,
  Button,
  Code,
  CopyButton,
  Group,
  Modal,
  NumberInput,
  Select,
  Stack,
  Table,
  Text,
  TextInput,
  Tooltip,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import {
  IconCheck,
  IconCopy,
  IconInfoCircle,
  IconTrash,
} from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import SettingsTitle from "@/components/settings/settings-title.tsx";
import { getAppName } from "@/lib/config.ts";
import useUserRole from "@/hooks/use-user-role.tsx";
import {
  createApiKey,
  getApiKeys,
  revokeApiKey,
} from "@/ee/api-key/services/api-key-service.ts";
import {
  ApiKeyScope,
  ICreatedApiKey,
} from "@/ee/api-key/types/api-key.types.ts";

const QUERY_KEY = ["api-keys"];

function fmt(date: string | null) {
  return date ? new Date(date).toLocaleDateString() : "—";
}

export default function ApiKeys() {
  const { t } = useTranslation();
  const { isAdmin } = useUserRole();
  const queryClient = useQueryClient();
  const origin = window.location.origin;

  const [name, setName] = useState("");
  const [scope, setScope] = useState<ApiKeyScope>("read");
  const [days, setDays] = useState<number | string>(90);
  const [created, setCreated] = useState<ICreatedApiKey | null>(null);

  const { data } = useQuery({
    queryKey: QUERY_KEY,
    queryFn: getApiKeys,
    enabled: isAdmin,
  });

  const createMutation = useMutation({
    mutationFn: createApiKey,
    onSuccess: (key) => {
      setCreated(key);
      setName("");
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    },
    onError: () =>
      notifications.show({
        color: "red",
        message: t("Failed to create API key"),
      }),
  });

  const revokeMutation = useMutation({
    mutationFn: revokeApiKey,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: QUERY_KEY }),
  });

  if (!isAdmin) {
    return <Text>{t("Only workspace admins can manage API keys.")}</Text>;
  }

  return (
    <>
      <Helmet>
        <title>
          {t("API keys")} - {getAppName()}
        </title>
      </Helmet>
      <SettingsTitle title={t("API keys")} />

      <Alert variant="light" color="gray" icon={<IconInfoCircle />} mb="md">
        <Text size="sm">
          {t(
            "API keys act with the permissions of the user who created them, so restricted spaces and pages stay protected.",
          )}
        </Text>
        <Text size="sm" mt={4}>
          MCP: <Code>{origin}/mcp</Code> ·{" "}
          <Code>Authorization: Bearer kr_…</Code>
        </Text>
      </Alert>

      <Group align="flex-end" mb="lg">
        <TextInput
          label={t("Name")}
          placeholder="Claude / n8n"
          value={name}
          onChange={(e) => setName(e.currentTarget.value)}
          maw={240}
        />
        <Select
          label={t("Access")}
          data={[
            { value: "read", label: t("Read only") },
            { value: "write", label: t("Read and write") },
          ]}
          value={scope}
          onChange={(v) => setScope((v as ApiKeyScope) ?? "read")}
          allowDeselect={false}
          w={170}
        />
        <NumberInput
          label={t("Expires in (days)")}
          value={days}
          onChange={(v) => setDays(typeof v === "bigint" ? Number(v) : v)}
          min={1}
          max={365}
          w={150}
        />
        <Button
          disabled={!name.trim()}
          loading={createMutation.isPending}
          onClick={() =>
            createMutation.mutate({
              name: name.trim(),
              scope,
              expiresInDays: Number(days) || 90,
            })
          }
        >
          {t("Create key")}
        </Button>
      </Group>

      <Table.ScrollContainer minWidth={640}>
        <Table verticalSpacing="xs">
          <Table.Thead>
            <Table.Tr>
              <Table.Th>{t("Name")}</Table.Th>
              <Table.Th>{t("Key")}</Table.Th>
              <Table.Th>{t("Access")}</Table.Th>
              <Table.Th>{t("Last used")}</Table.Th>
              <Table.Th>{t("Expires")}</Table.Th>
              <Table.Th />
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {data?.items.map((k) => (
              <Table.Tr key={k.id}>
                <Table.Td>
                  <Text size="sm">{k.name}</Text>
                  <Text size="xs" c="dimmed">
                    {k.creatorName}
                  </Text>
                </Table.Td>
                <Table.Td>
                  <Code>{k.prefix}…</Code>
                </Table.Td>
                <Table.Td>
                  <Badge color={k.scope === "write" ? "dark" : "gray"}>
                    {k.scope === "write" ? t("Read and write") : t("Read only")}
                  </Badge>
                </Table.Td>
                <Table.Td>{fmt(k.lastUsedAt)}</Table.Td>
                <Table.Td>{fmt(k.expiresAt)}</Table.Td>
                <Table.Td>
                  <Tooltip label={t("Revoke")}>
                    <ActionIcon
                      variant="subtle"
                      color="red"
                      aria-label={`${t("Revoke")}: ${k.name}`}
                      onClick={() => {
                        if (window.confirm(t("Revoke this API key?"))) {
                          revokeMutation.mutate({ apiKeyId: k.id });
                        }
                      }}
                    >
                      <IconTrash size={16} />
                    </ActionIcon>
                  </Tooltip>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>

      <Modal
        opened={!!created}
        onClose={() => setCreated(null)}
        title={t("Your new API key")}
        closeOnClickOutside={false}
      >
        <Stack>
          <Alert color="yellow">
            {t("Copy it now. It will not be shown again.")}
          </Alert>
          <Group wrap="nowrap">
            <Code style={{ wordBreak: "break-all" }} block>
              {created?.key}
            </Code>
            <CopyButton value={created?.key ?? ""}>
              {({ copied, copy }) => (
                <ActionIcon
                  variant="light"
                  onClick={copy}
                  aria-label={copied ? t("Copied") : t("Copy")}
                >
                  {copied ? <IconCheck size={16} /> : <IconCopy size={16} />}
                </ActionIcon>
              )}
            </CopyButton>
          </Group>
          <Button onClick={() => setCreated(null)}>{t("Done")}</Button>
        </Stack>
      </Modal>
    </>
  );
}
