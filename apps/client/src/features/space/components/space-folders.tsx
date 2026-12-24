import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ActionIcon, Alert, Button, Text } from "@mantine/core";
import {
  IconArrowLeft,
  IconArrowRight,
  IconLayoutGrid,
} from "@tabler/icons-react";
import { AnimatePresence, motion } from "motion/react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { EmptyState } from "@/components/ui/empty-state";
import {
  useGetSpacesQuery,
  useLatestPagesQuery,
} from "@/features/space/queries/space-query";
import { IPage } from "@/features/page/types/page.types";
import { SpaceFolder, SpaceFolderSkeleton } from "./space-folder";
import { SpaceFolderOpen } from "./space-folder-open";
import classes from "./space-folders.module.css";

/** The spaces the person belongs to, as folders with their latest pages
 * showing. A folder opens in place; its link still goes to the space. */
export default function SpaceFolders() {
  const { t } = useTranslation();
  const titleId = useId();
  const { data, isPending, isError, refetch } = useGetSpacesQuery({
    limit: 50,
  });
  const { data: latest } = useLatestPagesQuery();
  const [openId, setOpenId] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [edge, setEdge] = useState({ start: true, end: true });
  const trackRef = useRef<HTMLUListElement>(null);
  const returnFocusTo = useRef<string | null>(null);

  const spaces = data?.items ?? [];
  const openSpace = spaces.find((space) => space.id === openId);

  const pagesBySpace = useMemo(() => {
    const groups = new Map<string, IPage[]>();
    for (const page of latest?.items ?? []) {
      const group = groups.get(page.spaceId);
      if (group) group.push(page);
      else groups.set(page.spaceId, [page]);
    }
    return groups;
  }, [latest]);

  const measure = () => {
    const track = trackRef.current;
    if (!track) return;
    setEdge({
      start: track.scrollLeft < 8,
      end: track.scrollLeft + track.clientWidth > track.scrollWidth - 8,
    });
  };

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    return () => observer.disconnect();
  }, [openId, showAll, spaces.length]);

  useEffect(() => {
    if (openId || !returnFocusTo.current) return;
    document
      .getElementById(`space-folder-${returnFocusTo.current}`)
      ?.focus({ preventScroll: true });
    returnFocusTo.current = null;
  }, [openId]);

  const close = () => {
    returnFocusTo.current = openId;
    setOpenId(null);
  };

  const scroll = (direction: 1 | -1) =>
    trackRef.current?.scrollBy({
      left: direction * trackRef.current.clientWidth * 0.8,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });

  const overflows = !edge.start || !edge.end;

  return (
    <section aria-labelledby={titleId}>
      <div className={classes.header}>
        <h2 id={titleId} className={classes.heading}>
          {t("Your spaces")}
        </h2>
        {!openSpace && !showAll && overflows && (
          <div className={classes.arrows}>
            <ActionIcon
              variant="subtle"
              color="dark"
              size={44}
              aria-label={t("Previous spaces")}
              disabled={edge.start}
              onClick={() => scroll(-1)}
            >
              <IconArrowLeft size={20} />
            </ActionIcon>
            <ActionIcon
              variant="subtle"
              color="dark"
              size={44}
              aria-label={t("Next spaces")}
              disabled={edge.end}
              onClick={() => scroll(1)}
            >
              <IconArrowRight size={20} />
            </ActionIcon>
          </div>
        )}
        {spaces.length > 0 && (openSpace || overflows || showAll) && (
          <Button
            variant="default"
            size="md"
            onClick={() => (openSpace ? close() : setShowAll(!showAll))}
          >
            {openSpace
              ? t("Back to spaces")
              : showAll
                ? t("Show in one row")
                : t("View all")}
          </Button>
        )}
      </div>

      {isPending ? (
        <ul className={classes.row} aria-hidden="true">
          {Array.from({ length: 4 }, (_, i) => (
            <SpaceFolderSkeleton key={i} />
          ))}
        </ul>
      ) : isError ? (
        <Alert color="gray" title={t("Unable to load spaces")}>
          <Text size="sm" mb="sm">
            {t("Check your connection and try again.")}
          </Text>
          <Button variant="default" onClick={() => void refetch()}>
            {t("Try again")}
          </Button>
        </Alert>
      ) : spaces.length === 0 ? (
        <EmptyState
          icon={IconLayoutGrid}
          title={t("No spaces yet")}
          description={t(
            "Explore the available spaces to start working with your team.",
          )}
          action={
            <Button component={Link} to="/spaces" variant="default" mt="xs">
              {t("Explore spaces")}
            </Button>
          }
        />
      ) : (
        <AnimatePresence mode="popLayout" initial={false}>
          {openSpace ? (
            <SpaceFolderOpen
              key={openSpace.id}
              space={openSpace}
              onClose={close}
            />
          ) : (
            <motion.ul
              key="folders"
              ref={trackRef}
              onScroll={measure}
              exit={{ opacity: 0, transition: { duration: 0.1 } }}
              className={showAll ? classes.grid : classes.row}
            >
              {spaces.map((space) => (
                <SpaceFolder
                  key={space.id}
                  space={space}
                  pages={
                    latest
                      ? (pagesBySpace.get(space.id) ??
                        // The batch covers everything the person can see unless
                        // there is a next page, so only then ask per space.
                        (latest.meta.hasNextPage ? undefined : []))
                      : []
                  }
                  onOpen={() => setOpenId(space.id)}
                />
              ))}
            </motion.ul>
          )}
        </AnimatePresence>
      )}
      {showAll && !openSpace && data?.meta?.hasNextPage && (
        <Button component={Link} to="/spaces" variant="subtle" mt="sm">
          {t("View all spaces")}
        </Button>
      )}
    </section>
  );
}
