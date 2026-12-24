import { IconSearch } from "@tabler/icons-react";
import cx from "clsx";
import {
  ActionIcon,
  BoxProps,
  ElementProps,
  Tooltip,
  UnstyledButton,
} from "@mantine/core";
import classes from "./search-control.module.css";
import React from "react";
import { useTranslation } from "react-i18next";
import { platformModifierLabel } from "@/lib";

interface SearchControlProps extends BoxProps, ElementProps<"button"> {}

export function SearchControl({ className, ...others }: SearchControlProps) {
  const { t } = useTranslation();

  return (
    <UnstyledButton
      {...others}
      className={cx(classes.root, className)}
      aria-label={t("Search workspace")}
    >
      <IconSearch size={19} stroke={1.8} aria-hidden />
      <span className={classes.placeholder}>
        {t("Find a page, space, or person")}
      </span>
      <kbd className={classes.shortcut}>
        {platformModifierLabel === "⌘" ? "⌘ K" : "Ctrl K"}
      </kbd>
    </UnstyledButton>
  );
}

interface SearchMobileControlProps {
  onSearch: () => void;
}

export function SearchMobileControl({ onSearch }: SearchMobileControlProps) {
  const { t } = useTranslation();

  return (
    <Tooltip label={t("Search")} withArrow>
      <ActionIcon
        variant="subtle"
        color="dark"
        aria-label={t("Search")}
        onClick={onSearch}
        size={44}
      >
        <IconSearch size={21} stroke={1.8} />
      </ActionIcon>
    </Tooltip>
  );
}
