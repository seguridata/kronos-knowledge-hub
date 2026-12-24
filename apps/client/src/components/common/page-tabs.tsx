import { useId } from "react";
import { Tabs, Text } from "@mantine/core";
import {
  IconClockHour3,
  IconFiles,
  IconStar,
  IconUser,
  type TablerIcon,
} from "@tabler/icons-react";
import { useAtom } from "jotai";
import { motion } from "motion/react";
import { useTranslation } from "react-i18next";
import { PageRows, PageRowsSkeleton } from "@/components/common/page-rows";
import { EmptyState } from "@/components/ui/empty-state";
import { useFavoritesQuery } from "@/features/favorite/queries/favorite-query";
import { homeTabAtom } from "@/features/home/atoms/home-tab-atom";
import {
  useCreatedByQuery,
  useRecentChangesQuery,
} from "@/features/page/queries/page-query";
import classes from "./page-tabs.module.css";

type PanelProps = { spaceId?: string };

function RecentPages({ spaceId }: PanelProps) {
  const { t } = useTranslation();
  const query = useRecentChangesQuery(spaceId);
  const pages = query.data?.pages.flatMap((p) => p.items) ?? [];

  if (query.isLoading) return <PageRowsSkeleton />;
  if (query.isError) return <Text>{t("Failed to fetch recent pages")}</Text>;
  if (pages.length === 0) return <NoPages />;

  return (
    <PageRows
      rows={pages.map((page) => ({ ...page, date: page.updatedAt }))}
      hideSpace={!!spaceId}
      hasMore={query.hasNextPage}
      loadingMore={query.isFetchingNextPage}
      onLoadMore={() => query.fetchNextPage()}
    />
  );
}

function CreatedPages({ spaceId }: PanelProps) {
  const { t } = useTranslation();
  const query = useCreatedByQuery({ spaceId });
  const pages = query.data?.pages.flatMap((p) => p.items) ?? [];

  if (query.isLoading) return <PageRowsSkeleton />;
  if (query.isError) return <Text>{t("Failed to fetch pages")}</Text>;
  if (pages.length === 0) return <NoPages />;

  return (
    <PageRows
      rows={pages.map((page) => ({ ...page, date: page.createdAt }))}
      hideSpace={!!spaceId}
      hasMore={query.hasNextPage}
      loadingMore={query.isFetchingNextPage}
      onLoadMore={() => query.fetchNextPage()}
    />
  );
}

export function FavoritePages({ spaceId }: PanelProps) {
  const { t } = useTranslation();
  const query = useFavoritesQuery("page", spaceId);
  const favorites = (query.data?.pages.flatMap((p) => p.items) ?? []).filter(
    (favorite) => favorite.page,
  );

  if (query.isLoading) return <PageRowsSkeleton />;
  if (query.isError) return <Text>{t("Failed to fetch starred pages")}</Text>;
  if (favorites.length === 0) {
    return (
      <EmptyState
        icon={IconStar}
        title={t("No favorites yet")}
        description={t("Pages you star will show up here.")}
      />
    );
  }

  return (
    <PageRows
      rows={favorites.map((favorite) => ({
        ...favorite.page,
        space: favorite.space,
        date: favorite.createdAt,
      }))}
      hideSpace={!!spaceId}
      hasMore={query.hasNextPage}
      loadingMore={query.isFetchingNextPage}
      onLoadMore={() => query.fetchNextPage()}
    />
  );
}

function NoPages() {
  const { t } = useTranslation();
  return (
    <EmptyState
      icon={IconFiles}
      title={t("No pages yet")}
      description={t("Pages you create will show up here.")}
    />
  );
}

const TABS: { value: string; label: string; icon: TablerIcon }[] = [
  { value: "recent", label: "Recent", icon: IconClockHour3 },
  { value: "favorites", label: "Favorites", icon: IconStar },
  { value: "created", label: "Created by me", icon: IconUser },
];

type Props = {
  title: string;
  /** Limits the three lists to one space. */
  spaceId?: string;
};

export default function PageTabs({ title, spaceId }: Props) {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useAtom(homeTabAtom);
  const titleId = useId();

  return (
    <section className={classes.panel} aria-labelledby={titleId}>
      <Tabs
        variant="none"
        value={activeTab}
        onChange={(value) => {
          if (value) setActiveTab(value);
        }}
        keepMounted={false}
      >
        <div className={classes.header}>
          <h2 id={titleId} className={classes.heading}>
            {title}
          </h2>
          <Tabs.List className={classes.tabs}>
            {TABS.map(({ value, label, icon: Icon }) => (
              <Tabs.Tab key={value} value={value} className={classes.tab}>
                {activeTab === value && (
                  <motion.span
                    layoutId={`${titleId}-pill`}
                    className={classes.pill}
                    transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
                    style={{ borderRadius: 999 }}
                  />
                )}
                <span className={classes.tabLabel}>
                  <Icon size={17} stroke={1.9} aria-hidden />
                  {t(label)}
                </span>
              </Tabs.Tab>
            ))}
          </Tabs.List>
        </div>
        <Tabs.Panel value="recent">
          <RecentPages spaceId={spaceId} />
        </Tabs.Panel>
        <Tabs.Panel value="favorites">
          <FavoritePages spaceId={spaceId} />
        </Tabs.Panel>
        <Tabs.Panel value="created">
          <CreatedPages spaceId={spaceId} />
        </Tabs.Panel>
      </Tabs>
    </section>
  );
}
