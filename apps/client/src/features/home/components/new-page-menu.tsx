import { Button, Menu } from "@mantine/core";
import { IconPlus } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { CustomAvatar } from "@/components/ui/custom-avatar";
import { AvatarIconType } from "@/features/attachments/types/attachment.types";
import { useCreatePageInSpace } from "@/features/page/hooks/use-create-page-in-space";
import { useGetSpacesQuery } from "@/features/space/queries/space-query";
import { SpaceRole } from "@/lib/types";
import classes from "./new-page-menu.module.css";

/** Creates a page from the home page: a page always lives in a space, so the
 * only question is which one. */
export default function NewPageMenu() {
  const { t } = useTranslation();
  const { data } = useGetSpacesQuery({ limit: 50 });
  const { createPage, isCreating } = useCreatePageInSpace();
  const spaces = (data?.items ?? []).filter(
    (space) =>
      space.membership?.role && space.membership.role !== SpaceRole.READER,
  );

  if (spaces.length === 0) return null;

  return (
    <Menu position="bottom-end" width={264} shadow="lg">
      <Menu.Target>
        <Button
          size="lg"
          loading={isCreating}
          leftSection={<IconPlus size={20} className={classes.plus} />}
        >
          {t("New page")}
        </Button>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Label>{t("In which space?")}</Menu.Label>
        <div className={classes.list}>
          {spaces.map((space) => (
            <Menu.Item
              key={space.id}
              onClick={() => createPage(space)}
              leftSection={
                <CustomAvatar
                  name={space.name}
                  avatarUrl={space.logo}
                  type={AvatarIconType.SPACE_ICON}
                  size={26}
                />
              }
            >
              <span className={classes.name}>{space.name}</span>
            </Menu.Item>
          ))}
        </div>
      </Menu.Dropdown>
    </Menu>
  );
}
