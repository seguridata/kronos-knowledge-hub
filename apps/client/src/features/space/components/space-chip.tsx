import { Link } from "react-router-dom";
import { CustomAvatar } from "@/components/ui/custom-avatar";
import { AvatarIconType } from "@/features/attachments/types/attachment.types";
import { getSpaceUrl } from "@/lib/config";
import classes from "./space-chip.module.css";

type Props = {
  space: { name?: string; slug?: string; logo?: string };
};

/** Small tile plus name that links to the space a page lives in. */
export function SpaceChip({ space }: Props) {
  return (
    <Link to={getSpaceUrl(space.slug)} className={classes.chip}>
      <CustomAvatar
        name={space.name}
        avatarUrl={space.logo}
        type={AvatarIconType.SPACE_ICON}
        size={22}
      />
      <span className={classes.name}>{space.name}</span>
    </Link>
  );
}
