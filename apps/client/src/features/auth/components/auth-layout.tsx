import React from "react";
import { useTranslation } from "react-i18next";
import { CustomAvatar } from "@/components/ui/custom-avatar";
import classes from "./auth.module.css";

type AuthLayoutProps = {
  children: React.ReactNode;
};

const SHEETS = ["Ana", "Luis", "Marta"];

export function AuthLayout({ children }: AuthLayoutProps) {
  const { t } = useTranslation();

  return (
    <div className={classes.authPage}>
      <div className={classes.authGrid}>
        <section className={classes.story} aria-label={t("Product overview")}>
          <div className={classes.logo}>
            <img
              src="/icons/app-icon-192x192.png"
              alt=""
              width={34}
              height={34}
            />
            <span>
              SeguriData <span>Knowledge</span>
            </span>
          </div>
          <div className={classes.brandArt} aria-hidden="true">
            {SHEETS.map((seed) => (
              <div key={seed} className={classes.sheet}>
                <i />
                <i />
                <i />
                <i />
                <span className={classes.person}>
                  <CustomAvatar name={seed} avatarUrl="" size={36} />
                </span>
              </div>
            ))}
          </div>
          <h2>{t("Everything the team knows, in one place.")}</h2>
        </section>
        <main className={classes.formPanel}>
          <div className={classes.formContent}>{children}</div>
        </main>
      </div>
    </div>
  );
}
