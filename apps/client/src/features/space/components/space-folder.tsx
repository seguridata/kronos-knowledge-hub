import { CSSProperties, MouseEvent } from "react";
import { Skeleton } from "@mantine/core";
import { motion } from "motion/react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { CustomAvatar } from "@/components/ui/custom-avatar";
import { getTone } from "@/components/ui/tones";
import { AvatarIconType } from "@/features/attachments/types/attachment.types";
import StarButton from "@/features/favorite/components/star-button";
import { useRecentChangesQuery } from "@/features/page/queries/page-query";
import { getPageTitle } from "@/features/page/page.utils";
import { IPage } from "@/features/page/types/page.types";
import { ISpace } from "@/features/space/types/space.types";
import { prefetchSpace } from "@/features/space/queries/space-query";
import { formatMemberCount } from "@/lib";
import { getSpaceUrl } from "@/lib/config";
import classes from "./space-folder.module.css";

type Props = {
  space: ISpace;
  /** Latest pages, or undefined when the folder has to fetch its own. */
  pages?: IPage[];
  onOpen: () => void;
};

function FetchedSheets({ spaceId }: { spaceId: string }) {
  const { data } = useRecentChangesQuery(spaceId);
  return <Sheets pages={data?.pages[0]?.items ?? []} />;
}

function Sheets({ pages }: { pages: IPage[] }) {
  const { t } = useTranslation();
  return pages.slice(0, 3).map((page) => (
    <span key={page.id} className={classes.sheet}>
      {page.icon ? `${page.icon} ` : ""}
      {getPageTitle(page.title, page.isBase, t)}
    </span>
  ));
}

export function SpaceFolder({ space, pages, onOpen }: Props) {
  const { t } = useTranslation();
  const tone = getTone(space.name);

  const handleClick = (event: MouseEvent) => {
    // Keep the browser's "open in a new tab" gestures.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    event.preventDefault();
    onOpen();
  };

  return (
    <motion.li
      layoutId={`space-folder-${space.id}`}
      className={classes.folder}
      style={{ borderRadius: 24 }}
      onMouseEnter={() => prefetchSpace(space.slug, space.id)}
    >
      <div
        className={classes.cover}
        aria-hidden="true"
        style={{ "--cover": `var(--tone-${tone}-cover)` } as CSSProperties}
      >
        {pages ? (
          <Sheets pages={pages} />
        ) : (
          <FetchedSheets spaceId={space.id} />
        )}
      </div>
      <div className={classes.body}>
        <div className={classes.identity}>
          <CustomAvatar
            name={space.name}
            avatarUrl={space.logo}
            type={AvatarIconType.SPACE_ICON}
            size={36}
          />
          <h3 className={classes.name}>
            <Link
              id={`space-folder-${space.id}`}
              to={getSpaceUrl(space.slug)}
              onClick={handleClick}
              aria-expanded={false}
              title={space.name}
              className={classes.link}
            >
              {space.name}
            </Link>
          </h3>
          <span className={classes.star}>
            <StarButton type="space" spaceId={space.id} name={space.name} />
          </span>
        </div>
        <p className={classes.description}>{space.description}</p>
        <p className={classes.members}>
          {formatMemberCount(space.memberCount, t)}
        </p>
      </div>
    </motion.li>
  );
}

export function SpaceFolderSkeleton() {
  return (
    <li className={classes.folder} style={{ borderRadius: 24 }}>
      <div
        className={classes.cover}
        style={{ "--cover": "var(--app-hover)" } as CSSProperties}
      />
      <div className={classes.body}>
        <div className={classes.identity}>
          <Skeleton height={36} width={36} radius={10} />
          <Skeleton height={14} width="55%" radius="xl" />
        </div>
        <Skeleton height={11} width="90%" mt={20} radius="xl" />
        <Skeleton height={11} width="40%" mt={28} radius="xl" />
      </div>
    </li>
  );
}
