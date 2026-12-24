import { Button, Skeleton } from "@mantine/core";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { PageListIcon } from "@/components/common/page-list-icon";
import StarButton from "@/features/favorite/components/star-button";
import { SpaceChip } from "@/features/space/components/space-chip";
import { buildPageUrl, getPageTitle } from "@/features/page/page.utils";
import { formattedDate, relativeTime } from "@/lib/time";
import classes from "./page-rows.module.css";

export type PageRow = {
  id: string;
  slugId: string;
  title: string;
  icon?: string | null;
  isBase?: boolean;
  date: Date | string;
  space?: { name?: string; slug?: string; logo?: string };
};

type Props = {
  rows: PageRow[];
  /** Hide the space when every row belongs to the same one. */
  hideSpace?: boolean;
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
};

/** The shared list of pages: only the title is the link, so the space and the
 * star stay independent targets for keyboard and screen reader users. */
export function PageRows({
  rows,
  hideSpace,
  hasMore,
  loadingMore,
  onLoadMore,
}: Props) {
  const { t } = useTranslation();

  return (
    <>
      <ul className={classes.list} data-compact={hideSpace || undefined}>
        {rows.map((row) => {
          const title = getPageTitle(row.title, row.isBase, t);
          const date = new Date(row.date);
          return (
            <li key={row.id} className={classes.row}>
              <span className={classes.icon} aria-hidden="true">
                <PageListIcon icon={row.icon} isBase={row.isBase} />
              </span>
              <Link
                to={buildPageUrl(row.space?.slug, row.slugId, row.title)}
                className={classes.title}
              >
                {title}
              </Link>
              {!hideSpace && (
                <span className={classes.space}>
                  {row.space && <SpaceChip space={row.space} />}
                </span>
              )}
              <time
                className={classes.time}
                dateTime={date.toISOString()}
                title={formattedDate(date)}
              >
                {relativeTime(date)}
              </time>
              <span className={classes.star}>
                <StarButton type="page" pageId={row.id} name={title} />
              </span>
            </li>
          );
        })}
      </ul>
      {hasMore && (
        <Button
          variant="subtle"
          fullWidth
          mt="xs"
          onClick={onLoadMore}
          loading={loadingMore}
        >
          {t("Load more")}
        </Button>
      )}
    </>
  );
}

export function PageRowsSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className={classes.skeleton} aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i}>
          <Skeleton height={40} width={40} radius={12} />
          <Skeleton height={14} width={`${62 - (i % 3) * 12}%`} radius="xl" />
        </div>
      ))}
    </div>
  );
}
