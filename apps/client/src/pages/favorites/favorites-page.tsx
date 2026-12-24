import { Container, Text, Title } from "@mantine/core";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { FavoritePages } from "@/components/common/page-tabs";
import { getAppName } from "@/lib/config";
import classes from "@/styles/workspace-page.module.css";

export default function FavoritesPage() {
  const { t } = useTranslation();

  return (
    <>
      <Helmet>
        <title>
          {t("Favorites")} - {getAppName()}
        </title>
      </Helmet>
      <Container size={1000} className={classes.page}>
        <div className={classes.header}>
          <div className={classes.headerText}>
            <Title order={1} className={classes.title}>
              {t("Favorites")}
            </Title>
            <Text className={classes.description}>
              {t("Pages you star will show up here.")}
            </Text>
          </div>
        </div>
        <div className={classes.surface}>
          <FavoritePages />
        </div>
      </Container>
    </>
  );
}
