import { useId } from "react";
import { Skeleton, Tooltip } from "@mantine/core";
import { IconChecks } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { NotificationItem } from "@/features/notification/components/notification-item";
import {
  useMarkAllReadMutation,
  useNotificationsQuery,
  useUnreadCountQuery,
} from "@/features/notification/queries/notification-query";
import classes from "./home-notifications.module.css";

const MAX_ITEMS = 6;

/** The same notifications as the bell, already in view on the home page. */
export default function HomeNotifications() {
  const { t } = useTranslation();
  const titleId = useId();
  const { data, isLoading, isError } = useNotificationsQuery("all");
  const { data: unread } = useUnreadCountQuery();
  const markAllRead = useMarkAllReadMutation();
  const items = data?.pages[0]?.items.slice(0, MAX_ITEMS) ?? [];

  return (
    <section className={classes.panel} aria-labelledby={titleId}>
      <div className={classes.header}>
        <h2 id={titleId} className={classes.heading}>
          {t("Notifications")}
        </h2>
        {(unread?.count ?? 0) > 0 && (
          <Tooltip label={t("Mark all as read")} withArrow>
            <button
              type="button"
              className={classes.markAll}
              aria-label={t("Mark all as read")}
              disabled={markAllRead.isPending}
              onClick={() => markAllRead.mutate()}
            >
              <IconChecks size={20} aria-hidden />
            </button>
          </Tooltip>
        )}
      </div>
      {isLoading ? (
        <div className={classes.loading}>
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} height={40} radius="md" />
          ))}
        </div>
      ) : isError ? (
        <p className={classes.message}>{t("Failed to load notifications")}</p>
      ) : items.length > 0 ? (
        items.map((notification) => (
          <NotificationItem key={notification.id} notification={notification} />
        ))
      ) : (
        <p className={classes.message}>{t("No notifications")}</p>
      )}
    </section>
  );
}
