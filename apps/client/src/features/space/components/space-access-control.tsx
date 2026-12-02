import { Group, Select, Stack, Text } from "@mantine/core";
import { IconLock, IconUsersGroup } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import {
  useSetSpaceAccessMutation,
  useSpaceQuery,
} from "@/features/space/queries/space-query.ts";
import { SpaceAccessMode } from "@/features/space/types/space.types.ts";
import { SpaceRole } from "@/lib/types.ts";

interface SpaceAccessControlProps {
  spaceId: string;
  readOnly?: boolean;
}

/**
 * Privacidad del espacio. "Todo el workspace" añade al grupo por defecto como
 * miembro; "Solo añadidos" lo quita y deja únicamente a los grupos y usuarios
 * de la lista de miembros (puede quedar solo el administrador = nadie más).
 * Los admins del workspace no ven un espacio restringido sin ser miembros.
 */
export function SpaceAccessControl({
  spaceId,
  readOnly,
}: SpaceAccessControlProps) {
  const { t } = useTranslation();
  const { data: space } = useSpaceQuery(spaceId);
  const mutation = useSetSpaceAccessMutation();

  if (!space || space.isPersonal) return null;

  const mode: SpaceAccessMode = space.accessMode ?? "restricted";

  const apply = (nextMode: SpaceAccessMode, role?: string) =>
    mutation.mutate({ spaceId, mode: nextMode, role });

  return (
    <Stack gap="xs" mb="md">
      <Group gap="sm" align="flex-end" wrap="wrap">
        <Select
          label={t("Who can access this space")}
          w={280}
          allowDeselect={false}
          disabled={readOnly || mutation.isPending}
          value={mode}
          leftSection={
            mode === "workspace" ? (
              <IconUsersGroup size={16} />
            ) : (
              <IconLock size={16} />
            )
          }
          data={[
            { value: "workspace", label: t("Everyone in the workspace") },
            {
              value: "restricted",
              label: t("Only added groups and users"),
            },
          ]}
          onChange={(value) => {
            if (value && value !== mode) {
              apply(
                value as SpaceAccessMode,
                value === "workspace" ? SpaceRole.READER : undefined,
              );
            }
          }}
        />

        {mode === "workspace" && (
          <Select
            label={t("Permission for everyone")}
            w={200}
            allowDeselect={false}
            disabled={readOnly || mutation.isPending}
            value={space.workspaceRole ?? SpaceRole.READER}
            data={[
              { value: SpaceRole.WRITER, label: t("Can edit") },
              { value: SpaceRole.READER, label: t("Can view") },
            ]}
            onChange={(value) => value && apply("workspace", value)}
          />
        )}
      </Group>

      <Text size="xs" c="dimmed">
        {mode === "workspace"
          ? t(
              "Any workspace member can access this space. Pages can still be restricted individually.",
            )
          : t(
              "Only the groups and users listed below can see this space, even workspace admins. Add them with the button, or leave only the admin for a fully private space.",
            )}
      </Text>
    </Stack>
  );
}
