import {
  ActionIcon,
  Box,
  Group,
  Tooltip,
  UnstyledButton,
} from "@mantine/core";
import classes from "./app-header.module.css";
import React from "react";
import TopMenu from "@/components/layouts/global/top-menu.tsx";
import { Link, useLocation } from "react-router-dom";
import { IconHome, IconSparkles } from "@tabler/icons-react";
import useToggleAside from "@/hooks/use-toggle-aside.tsx";
import APP_ROUTE from "@/lib/app-route.ts";
import { useAtom } from "jotai";
import {
  desktopSidebarAtom,
  mobileSidebarAtom,
} from "@/components/layouts/global/hooks/atoms/sidebar-atom.ts";
import { useToggleSidebar } from "@/components/layouts/global/hooks/hooks/use-toggle-sidebar.ts";
import SidebarToggle from "@/components/ui/sidebar-toggle-button.tsx";
import { useTranslation } from "react-i18next";
import {
  SearchControl,
  SearchMobileControl,
} from "@/features/search/components/search-control.tsx";
import {
  searchSpotlight,
  shareSearchSpotlight,
} from "@/features/search/constants.ts";
import { NotificationPopover } from "@/features/notification/components/notification-popover.tsx";
import { workspaceAtom } from "@/features/user/atoms/current-user-atom.ts";

export function AppHeader() {
  const { t } = useTranslation();
  const [mobileOpened] = useAtom(mobileSidebarAtom);
  const toggleMobile = useToggleSidebar(mobileSidebarAtom);

  const [desktopOpened] = useAtom(desktopSidebarAtom);
  const toggleDesktop = useToggleSidebar(desktopSidebarAtom);
  const location = useLocation();
  const toggleAside = useToggleAside();
  const [workspace] = useAtom(workspaceAtom);
  const aiChatEnabled = workspace?.settings?.ai?.chat === true;

  const isPageRoute = location.pathname.includes("/p/");

  // The global sidebar already has Home. Spaces, settings and AI replace that
  // sidebar with their own, so only there the header offers the way back.
  const showHomeLink = /^\/(s|settings|ai)(\/|$)/.test(location.pathname);

  return (
    <>
      <Group
        h="100%"
        justify="space-between"
        wrap={"nowrap"}
        gap="sm"
        className={classes.headerInner}
      >
        <Group wrap="nowrap" gap={8} className={classes.start}>
          <Tooltip label={t("Sidebar toggle")}>
            <SidebarToggle
              aria-label={t("Sidebar toggle")}
              opened={mobileOpened}
              onClick={toggleMobile}
              hiddenFrom="sm"
              size={44}
            />
          </Tooltip>

          <Tooltip label={t("Sidebar toggle")}>
            <SidebarToggle
              aria-label={t("Sidebar toggle")}
              opened={desktopOpened}
              onClick={toggleDesktop}
              visibleFrom="sm"
              size={44}
            />
          </Tooltip>

          <Link
            to="/home"
            className={classes.brand}
            aria-label="SeguriData Knowledge"
          >
            <Box className={classes.brandIcon}>
              <img
                src="/icons/app-icon-192x192.png"
                alt=""
                width={30}
                height={30}
              />
            </Box>
            <span className={classes.brandName}>
              <span className={classes.companyName}>SeguriData</span>{" "}
              <span className={classes.productName}>Knowledge</span>
            </span>
          </Link>

          {showHomeLink && (
            <Box visibleFrom="md">
              <Link to={APP_ROUTE.HOME} className={classes.link}>
                <IconHome size={18} stroke={1.8} aria-hidden />
                {t("Home")}
              </Link>
            </Box>
          )}
        </Group>

        <Box visibleFrom="sm" className={classes.search}>
          <SearchControl onClick={searchSpotlight.open} />
        </Box>

        <Group wrap="nowrap" gap={4} className={classes.accountControls}>
          <Box hiddenFrom="sm">
            <SearchMobileControl onSearch={searchSpotlight.open} />
          </Box>
          {aiChatEnabled && (
            <>
              <UnstyledButton
                component={Link}
                to="/ai"
                className={classes.link}
                visibleFrom="sm"
                onClick={(e: React.MouseEvent) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) {
                    return;
                  }
                  if (isPageRoute) {
                    e.preventDefault();
                    toggleAside("chat");
                  }
                }}
              >
                {t("AI Chat")}
              </UnstyledButton>
              <Tooltip label={t("AI Chat")} openDelay={250} withArrow>
                <ActionIcon
                  component={Link}
                  to="/ai"
                  variant="subtle"
                  color="dark"
                  size={44}
                  hiddenFrom="sm"
                  aria-label={t("AI Chat")}
                  onClick={(e: React.MouseEvent) => {
                    if (
                      e.metaKey ||
                      e.ctrlKey ||
                      e.shiftKey ||
                      e.button === 1
                    ) {
                      return;
                    }
                    if (isPageRoute) {
                      e.preventDefault();
                      toggleAside("chat");
                    }
                  }}
                >
                  <IconSparkles size={20} stroke={2} />
                </ActionIcon>
              </Tooltip>
            </>
          )}
          <NotificationPopover />
          <TopMenu />
        </Group>
      </Group>
    </>
  );
}
