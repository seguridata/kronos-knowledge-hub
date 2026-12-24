import { useEffect, useState } from "react";
import { Button } from "@mantine/core";
import { IconFocus2 } from "@tabler/icons-react";
import { useAtomValue } from "jotai";
import { AnimatePresence, motion } from "motion/react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import PageTabs from "@/components/common/page-tabs";
import HomeAiPrompt from "@/features/home/components/home-ai-prompt";
import HomeNotifications from "@/features/home/components/home-notifications";
import NewPageMenu from "@/features/home/components/new-page-menu";
import { searchSpotlight } from "@/features/search/constants";
import SpaceFolders from "@/features/space/components/space-folders";
import { userAtom } from "@/features/user/atoms/current-user-atom";
import { getAppName } from "@/lib/config";
import classes from "./home.module.css";

export default function Home() {
  const { t, i18n } = useTranslation();
  const user = useAtomValue(userAtom);
  const firstName = user?.name?.trim().split(/\s+/)[0];
  const hour = new Date().getHours();
  const greeting = t(
    hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening",
  );
  const [focusMode, setFocusMode] = useState(() => {
    try {
      return localStorage.getItem("seguridata:home-focus-mode") === "true";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      const target = event.target;
      const isTyping =
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          !!target.closest("input, textarea, select, [role='textbox']"));
      if (isTyping || event.defaultPrevented || event.altKey) return;
      if (
        event.key === "/" ||
        ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k")
      ) {
        event.preventDefault();
        searchSpotlight.open();
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  const toggleFocusMode = () => {
    setFocusMode((current) => {
      try {
        localStorage.setItem("seguridata:home-focus-mode", String(!current));
      } catch {
        /* Preference remains available for this session. */
      }
      return !current;
    });
  };

  return (
    <>
      <Helmet>
        <title>
          {t("Home")} - {getAppName()}
        </title>
      </Helmet>
      <div className={classes.page}>
        <div className={classes.header}>
          <div className={classes.greeting}>
            <p className={classes.date}>
              {new Intl.DateTimeFormat(i18n.resolvedLanguage, {
                weekday: "long",
                day: "numeric",
                month: "long",
              }).format(new Date())}
            </p>
            <h1 className={classes.title}>
              {firstName ? `${greeting}, ${firstName}` : greeting}
            </h1>
          </div>
          <div className={classes.actions}>
            <Button
              variant="default"
              size="lg"
              className={classes.focusButton}
              leftSection={<IconFocus2 size={20} stroke={1.8} />}
              aria-pressed={focusMode}
              title={
                focusMode
                  ? t("Show all sections")
                  : t("Keep only the essentials")
              }
              onClick={toggleFocusMode}
            >
              {t("Focus")}
            </Button>
            <NewPageMenu />
          </div>
        </div>

        <AnimatePresence initial={false} mode="popLayout">
          {!focusMode && (
            <motion.div
              key="spaces"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.12 } }}
              className={classes.section}
            >
              <SpaceFolders />
            </motion.div>
          )}
        </AnimatePresence>

        <HomeAiPrompt />

        <div className={classes.work} data-focus-mode={focusMode || undefined}>
          <PageTabs title={t("Continue working")} />
          {!focusMode && <HomeNotifications />}
        </div>
      </div>
    </>
  );
}
