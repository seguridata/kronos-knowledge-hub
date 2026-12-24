import {
  differenceInCalendarDays,
  formatDistanceStrict,
  isToday,
  isYesterday,
} from "date-fns";
import i18n from "@/i18n.ts";
import { formatLocalized, getDateFnsLocale } from "@/lib/date-locale.ts";

export function timeAgo(date: Date) {
  return formatDistanceStrict(new Date(date), new Date(), {
    addSuffix: true,
    locale: getDateFnsLocale(),
  });
}

export function formattedDate(date: Date) {
  const locale = getDateFnsLocale();
  if (isToday(date)) {
    return i18n.t("Today, {{time}}", {
      time: formatLocalized(date, "h:mma", "p", locale),
    });
  } else if (isYesterday(date)) {
    return i18n.t("Yesterday, {{time}}", {
      time: formatLocalized(date, "h:mma", "p", locale),
    });
  } else {
    return formatLocalized(date, "MMM dd, yyyy, h:mma", "PPp", locale);
  }
}

/** Compact relative time for lists ("12 min ago", "yesterday"). Falls back to
 * a short date after a week. Pair it with the full date in a `title`. */
export function relativeTime(date: Date | string) {
  const value = new Date(date);
  const now = new Date();
  const minutes = Math.floor((now.getTime() - value.getTime()) / 60_000);
  const format = new Intl.RelativeTimeFormat(i18n.language, {
    numeric: "auto",
    style: "short",
  });

  if (minutes < 1) return i18n.t("now");
  if (minutes < 60) return format.format(-minutes, "minute");
  if (isToday(value)) return format.format(-Math.floor(minutes / 60), "hour");

  const days = differenceInCalendarDays(now, value);
  if (days < 7) return format.format(-days, "day");

  return new Intl.DateTimeFormat(i18n.language, {
    day: "numeric",
    month: "short",
    ...(value.getFullYear() !== now.getFullYear() && { year: "numeric" }),
  }).format(value);
}
