import { Avatar, Text, Tooltip } from "@mantine/core";
import { IconBell } from "@tabler/icons-react";
import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { CustomAvatar } from "@/components/ui/custom-avatar";
import { buildPageUrl, getPageTitle } from "@/features/page/page.utils";
import { formattedDate, relativeTime } from "@/lib/time";
import { INotification } from "../types/notification.types";
import { useMarkReadMutation } from "../queries/notification-query";
import classes from "../notification.module.css";

type NotificationItemProps = {
  notification: INotification;
  onNavigate?: () => void;
};

export function NotificationItem({
  notification,
  onNavigate,
}: NotificationItemProps) {
  const { t } = useTranslation();
  const markRead = useMarkReadMutation();

  const isUnread = !notification.readAt;

  const getNotificationMessageKey = (): string => {
    switch (notification.type) {
      case "comment.user_mention":
        return "<bold>{{name}}</bold> mentioned you in a comment";
      case "comment.created":
        return "<bold>{{name}}</bold> commented on a page";
      case "comment.resolved":
        return "<bold>{{name}}</bold> resolved a comment";
      case "page.user_mention":
        return "<bold>{{name}}</bold> mentioned you on a page";
      case "page.permission_granted":
        return notification.data?.role === "writer"
          ? "<bold>{{name}}</bold> gave you edit access to a page"
          : "<bold>{{name}}</bold> gave you view access to a page";
      case "page.updated":
        return "<bold>{{name}}</bold> updated a page";
      case "page.verified":
        return "<bold>{{name}}</bold> verified a page";
      case "page.approval_requested":
        return "<bold>{{name}}</bold> submitted a page for your approval";
      case "page.approval_rejected":
        return "<bold>{{name}}</bold> returned a page for revision";
      case "page.verification_expiring":
        return "Page verification expires soon";
      case "page.verification_expired":
        return "Page verification has expired";
      default:
        return "";
    }
  };

  const pageUrl =
    notification.page && notification.space
      ? buildPageUrl(
          notification.space.slug,
          notification.page.slugId,
          notification.page.title,
        )
      : undefined;

  const markReadIfNeeded = () => {
    if (isUnread) {
      markRead.mutate([notification.id]);
    }
  };

  const handleClick = () => {
    markReadIfNeeded();
    onNavigate?.();
  };

  const createdAt = new Date(notification.createdAt);

  return (
    <div className={classes.item} data-unread={isUnread || undefined}>
      {notification.actor ? (
        <CustomAvatar
          avatarUrl={notification.actor.avatarUrl}
          name={notification.actor.name}
          size={38}
        />
      ) : (
        <Avatar size={38} color="gray" radius="xl">
          <IconBell size={18} />
        </Avatar>
      )}

      <div className={classes.body}>
        <Link
          to={pageUrl ?? ""}
          onClick={handleClick}
          // auxclick fires for all non-primary buttons; guard to middle-click only (button 1)
          // so that right-click (button 2, context menu) does not mark as read
          onAuxClick={(e: React.MouseEvent) =>
            e.button === 1 && markReadIfNeeded()
          }
          className={classes.message}
        >
          <Trans
            i18nKey={getNotificationMessageKey()}
            values={{ name: notification.actor?.name }}
            components={{ bold: <Text span inherit fw={600} /> }}
          />
        </Link>
        <span className={classes.meta}>
          {notification.page && (
            <span className={classes.pageTitle}>
              {notification.page.icon ? `${notification.page.icon} ` : ""}
              {getPageTitle(notification.page.title, undefined, t)}
            </span>
          )}
          <time
            dateTime={createdAt.toISOString()}
            title={formattedDate(createdAt)}
          >
            {relativeTime(createdAt)}
          </time>
        </span>
      </div>

      {isUnread && (
        <Tooltip label={t("Mark as read")} withArrow>
          <button
            type="button"
            className={classes.markRead}
            aria-label={t("Mark as read")}
            onClick={markReadIfNeeded}
          />
        </Tooltip>
      )}
    </div>
  );
}
