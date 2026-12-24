import { CSSProperties, useEffect, useRef } from "react";
import { ActionIcon, Button } from "@mantine/core";
import {
  IconArrowRight,
  IconFiles,
  IconLock,
  IconPlus,
  IconX,
} from "@tabler/icons-react";
import { motion } from "motion/react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { PageRows, PageRowsSkeleton } from "@/components/common/page-rows";
import { CustomAvatar } from "@/components/ui/custom-avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { getTone } from "@/components/ui/tones";
import { AvatarIconType } from "@/features/attachments/types/attachment.types";
import StarButton from "@/features/favorite/components/star-button";
import { useCreatePageInSpace } from "@/features/page/hooks/use-create-page-in-space";
import { useRecentChangesQuery } from "@/features/page/queries/page-query";
import {
  SpaceCaslAction,
  SpaceCaslSubject,
} from "@/features/space/permissions/permissions.type";
import { useSpaceAbility } from "@/features/space/permissions/use-space-ability";
import {
  useSpaceMembersInfiniteQuery,
  useSpaceQuery,
} from "@/features/space/queries/space-query";
import { ISpace } from "@/features/space/types/space.types";
import { formatMemberCount } from "@/lib";
import { getSpaceUrl } from "@/lib/config";
import classes from "./space-folder-open.module.css";

const MAX_PAGES = 7;
const MAX_FACES = 5;

type Props = {
  space: ISpace;
  onClose: () => void;
};

export function SpaceFolderOpen({ space, onClose }: Props) {
  const { t } = useTranslation();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const tone = getTone(space.name);
  const { data: detail } = useSpaceQuery(space.id);
  const ability = useSpaceAbility(detail?.membership?.permissions);
  const { data: members } = useSpaceMembersInfiniteQuery(space.id);
  const { data: recent, isLoading } = useRecentChangesQuery(space.id);
  const { createPage, isCreating } = useCreatePageInSpace();

  const pages = recent?.pages[0]?.items.slice(0, MAX_PAGES) ?? [];
  const people = (members?.pages[0]?.items ?? [])
    .filter((member) => member.type === "user")
    .slice(0, MAX_FACES);

  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <motion.div
      layoutId={`space-folder-${space.id}`}
      className={classes.panel}
      style={{ borderRadius: 24 }}
      transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
      }}
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.18, delay: 0.06 }}
        className={classes.columns}
      >
        <div
          className={classes.about}
          style={
            {
              "--cover": `var(--tone-${tone}-cover)`,
              "--on-cover": `var(--tone-${tone}-on-cover)`,
            } as CSSProperties
          }
        >
          <CustomAvatar
            name={space.name}
            avatarUrl={space.logo}
            type={AvatarIconType.SPACE_ICON}
            size={48}
          />
          <h3 ref={titleRef} tabIndex={-1} className={classes.name}>
            {space.name}
          </h3>
          {space.description && (
            <p className={classes.description}>{space.description}</p>
          )}
          <div className={classes.members}>
            {people.length > 0 && (
              <span className={classes.faces}>
                {people.map((person) => (
                  <CustomAvatar
                    key={person.id}
                    name={person.name}
                    avatarUrl={
                      person.type === "user" ? person.avatarUrl : undefined
                    }
                    size={32}
                  />
                ))}
              </span>
            )}
            {formatMemberCount(space.memberCount, t)}
          </div>
          {detail?.accessMode === "restricted" && (
            <p className={classes.restricted}>
              <IconLock size={16} aria-hidden />
              {t("Only added people can enter")}
            </p>
          )}
          <div className={classes.actions}>
            {ability.can(SpaceCaslAction.Manage, SpaceCaslSubject.Page) && (
              <Button
                variant="default"
                size="md"
                leftSection={<IconPlus size={18} />}
                loading={isCreating}
                onClick={() => createPage(space)}
              >
                {t("New page")}
              </Button>
            )}
            <span className={classes.star}>
              <StarButton type="space" spaceId={space.id} name={space.name} />
            </span>
          </div>
        </div>

        <div className={classes.pages}>
          <div className={classes.pagesHeader}>
            <h4>{t("Latest pages")}</h4>
            <Button
              component={Link}
              to={getSpaceUrl(space.slug)}
              variant="subtle"
              rightSection={<IconArrowRight size={17} />}
            >
              {t("Open space")}
            </Button>
            <ActionIcon
              variant="subtle"
              color="dark"
              size={44}
              aria-label={t("Close {{name}}", { name: space.name })}
              onClick={onClose}
            >
              <IconX size={20} />
            </ActionIcon>
          </div>
          {isLoading ? (
            <PageRowsSkeleton rows={4} />
          ) : pages.length > 0 ? (
            <PageRows
              rows={pages.map((page) => ({ ...page, date: page.updatedAt }))}
              hideSpace
            />
          ) : (
            <EmptyState
              icon={IconFiles}
              title={t("No pages yet")}
              description={t("Pages you create will show up here.")}
            />
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
