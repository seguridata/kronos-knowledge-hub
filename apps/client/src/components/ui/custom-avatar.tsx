import React from "react";
import { Avatar } from "@mantine/core";
import { getAvatarUrl } from "@/lib/config.ts";
import { AvatarIconType } from "@/features/attachments/types/attachment.types.ts";
import { getTone } from "@/components/ui/tones.ts";
import { Face, getFaceShape } from "@/components/ui/face.tsx";

interface CustomAvatarProps {
  avatarUrl?: string;
  name: string;
  color?: string;
  size?: string | number;
  radius?: string | number;
  variant?: string;
  style?: any;
  component?: any;
  type?: AvatarIconType;
  mt?: string | number;
}

function getInitial(name: string) {
  const letters = name.replace(/[^\p{L}\p{N}]/gu, "") || name;
  return (Array.from(letters)[0] ?? "").toUpperCase();
}

/**
 * Uploaded photo or logo when there is one. Otherwise spaces and workspaces
 * get a one-letter tile and people get a face, both in one of the shared
 * tones picked from the name, so they stay recognizable across the app.
 * `color` and `variant` are accepted for existing callers but the tone wins.
 */
export const CustomAvatar = React.forwardRef<
  HTMLInputElement,
  CustomAvatarProps
>(
  (
    {
      avatarUrl,
      name,
      type,
      color: _color,
      variant: _variant,
      ...props
    }: CustomAvatarProps,
    ref,
  ) => {
    const avatarLink = getAvatarUrl(avatarUrl, type);
    const tone = getTone(name);

    // Workspace and space logos are often non-square (e.g. wide wordmark
    // lockups). Mantine's Avatar defaults to object-fit: cover, which crops
    // them, so logos are letterboxed instead.
    const isTile =
      type === AvatarIconType.WORKSPACE_ICON ||
      type === AvatarIconType.SPACE_ICON;

    const shape = isTile ? "28%" : getFaceShape(name);

    return (
      <Avatar
        ref={ref}
        src={avatarLink}
        name={name}
        alt={name}
        styles={{
          ...(avatarLink ? undefined : { root: { borderRadius: shape } }),
          ...(isTile
            ? { image: { objectFit: "contain" as const, padding: 2 } }
            : undefined),
          placeholder: {
            padding: 0,
            border: 0,
            borderRadius: "inherit",
            color: `var(--tone-${tone}-on-tile)`,
            background: `var(--tone-${tone}-tile)`,
            boxShadow: "inset 0 0 0 1px rgb(128 128 128 / 22%)",
            fontWeight: 600,
            fontSize: "calc(var(--avatar-size) * 0.42)",
          },
        }}
        {...props}
      >
        {isTile ? getInitial(name ?? "") : <Face name={name} />}
      </Avatar>
    );
  },
);
