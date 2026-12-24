import React from "react";
import {
  IconLayoutSidebar,
  IconLayoutSidebarFilled,
} from "@tabler/icons-react";
import { ActionIcon, ActionIconProps, BoxProps, ElementProps } from "@mantine/core";

export interface SidebarToggleProps extends BoxProps, ElementProps<"button"> {
  size?: ActionIconProps["size"];
  opened?: boolean;
}

const SidebarToggle = React.forwardRef<HTMLButtonElement, SidebarToggleProps>(
  ({ opened, size = "sm", ...others }, ref) => {
    return (
      <ActionIcon
        size={size}
        aria-expanded={opened}
        {...others}
        variant="subtle"
        color="dark"
        ref={ref}
      >
        {opened ? (
          <IconLayoutSidebar size={21} stroke={1.8} />
        ) : (
          <IconLayoutSidebarFilled size={21} />
        )}
      </ActionIcon>
    );
  }
);

export default SidebarToggle;
