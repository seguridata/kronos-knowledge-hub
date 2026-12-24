import { useState } from "react";
import {
  Alert,
  Button,
  Container,
  Skeleton,
  Text,
  Title,
} from "@mantine/core";
import { IconPlus, IconUsers } from "@tabler/icons-react";
import { Link, useParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import PageTabs from "@/components/common/page-tabs";
import StarButton from "@/features/favorite/components/star-button";
import { useGetSpaceBySlugQuery } from "@/features/space/queries/space-query";
import { useSpaceAbility } from "@/features/space/permissions/use-space-ability";
import {
  SpaceCaslAction,
  SpaceCaslSubject,
} from "@/features/space/permissions/permissions.type";
import { useTreeMutation } from "@/features/page/tree/hooks/use-tree-mutation";
import { CustomAvatar } from "@/components/ui/custom-avatar";
import { AvatarIconType } from "@/features/attachments/types/attachment.types";
import { getAppName } from "@/lib/config";
import { formatMemberCount } from "@/lib";
import classes from "@/styles/workspace-page.module.css";

export default function SpaceHome() {
  const { t } = useTranslation();
  const { spaceSlug } = useParams();
  const {
    data: space,
    isLoading,
    isError,
    refetch,
  } = useGetSpaceBySlugQuery(spaceSlug);
  const ability = useSpaceAbility(space?.membership?.permissions);
  const { handleCreate } = useTreeMutation(space?.id ?? "");
  const [creating, setCreating] = useState(false);
  async function createPage() {
    setCreating(true);
    try {
      await handleCreate(null);
    } catch {
      /* The existing page mutation displays the error notification. */
    } finally {
      setCreating(false);
    }
  }
  return (
    <>
      <Helmet>
        <title>
          {space?.name || t("Overview")} - {getAppName()}
        </title>
      </Helmet>
      <Container size={1000} className={classes.page}>
        {isLoading ? (
          <Skeleton height={140} radius="lg" />
        ) : isError ? (
          <Alert color="gray" title={t("Unable to load spaces")}>
            <Button variant="default" onClick={() => void refetch()}>
              {t("Try again")}
            </Button>
          </Alert>
        ) : (
          space && (
            <>
              <Link to="/spaces" className={classes.crumb}>
                {t("Spaces")} / {t("Overview")}
              </Link>
              <div className={classes.header}>
                <div className={classes.identity}>
                  <CustomAvatar
                    name={space.name}
                    avatarUrl={space.logo}
                    type={AvatarIconType.SPACE_ICON}
                    size={56}
                  />
                  <div className={classes.headerText}>
                    <Title order={1} className={classes.title}>
                      {space.name}
                    </Title>
                    {space.description && (
                      <Text className={classes.description}>
                        {space.description}
                      </Text>
                    )}
                    {space.memberCount !== undefined && (
                      <Text className={classes.meta}>
                        <IconUsers size={16} aria-hidden />
                        {formatMemberCount(space.memberCount, t)}
                      </Text>
                    )}
                  </div>
                </div>
                <div className={classes.actions}>
                  <StarButton
                    type="space"
                    spaceId={space.id}
                    name={space.name}
                  />
                  {ability.can(
                    SpaceCaslAction.Manage,
                    SpaceCaslSubject.Page,
                  ) && (
                    <Button
                      size="md"
                      leftSection={
                        <IconPlus size={18} className={classes.plus} />
                      }
                      loading={creating}
                      onClick={createPage}
                    >
                      {t("New page")}
                    </Button>
                  )}
                </div>
              </div>
              <PageTabs title={t("Pages")} spaceId={space.id} />
            </>
          )
        )}
      </Container>
    </>
  );
}
