import { Box, Button, Group, Title } from "@mantine/core";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useFavoritesQuery } from "@/features/favorite/queries/favorite-query";
import { CustomAvatar } from "@/components/ui/custom-avatar";
import { AvatarIconType } from "@/features/attachments/types/attachment.types";
import { getSpaceUrl } from "@/lib/config";
import { prefetchSpace } from "@/features/space/queries/space-query";
import StarButton from "@/features/favorite/components/star-button";
import { IconChevronDown } from "@tabler/icons-react";
import classes from "./favorite-spaces-grid.module.css";

const INITIAL_COUNT = 8;

export default function FavoriteSpacesGrid() {
  const { t } = useTranslation();
  const { data } = useFavoritesQuery("space");
  const [expanded, setExpanded] = useState(false);

  const allSpaces = (data?.pages.flatMap((p) => p.items) ?? [])
    .filter((fav) => fav.space)
    .sort((a, b) => a.space!.name.localeCompare(b.space!.name));

  if (allSpaces.length === 0) return null;

  const visibleSpaces = expanded
    ? allSpaces
    : allSpaces.slice(0, INITIAL_COUNT);

  return (
    <Box mb="xl">
      <Title order={2} fz={20} fw={600} mb={14}>
        {t("Favorite spaces")}
      </Title>

      <ul className={classes.grid}>
        {visibleSpaces.map((fav) => (
          <li
            key={fav.id}
            className={classes.card}
            onMouseEnter={() => prefetchSpace(fav.space!.slug, fav.space!.id)}
          >
            <CustomAvatar
              name={fav.space!.name}
              avatarUrl={fav.space!.logo}
              type={AvatarIconType.SPACE_ICON}
              size={36}
            />
            <Link to={getSpaceUrl(fav.space!.slug)} className={classes.link}>
              {fav.space!.name}
              <span className={classes.hitArea} />
            </Link>
            <span className={classes.star}>
              <StarButton
                type="space"
                spaceId={fav.space!.id}
                name={fav.space!.name}
              />
            </span>
          </li>
        ))}
      </ul>

      {!expanded && allSpaces.length > INITIAL_COUNT && (
        <Group justify="center" mt="sm">
          <Button
            variant="subtle"
            rightSection={<IconChevronDown size={14} />}
            onClick={() => setExpanded(true)}
          >
            {t("Show more")}
          </Button>
        </Group>
      )}
    </Box>
  );
}
