import type { ReactNode, SVGProps } from "react";

interface IconProps extends SVGProps<SVGSVGElement> {
  children: ReactNode;
}

interface MenuIconProps {
  open?: boolean;
}

// Small inline SVG icons, so no icon library is needed.
export function Icon({ children, ...props }: IconProps) {
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

const BOLT = "M13 2 3 14h9l-1 8 10-12h-9l1-8z";

export const BoltIcon = () => (
  <Icon>
    <path d={BOLT} />
  </Icon>
);

export const BoltSolidIcon = () => (
  <Icon fill="currentColor" strokeWidth="1">
    <path d={BOLT} />
  </Icon>
);

export const UserIcon = () => (
  <Icon>
    <circle cx="12" cy="7.5" r="4" />
    <path d="M4.5 21v-1.5a5 5 0 0 1 5-5h5a5 5 0 0 1 5 5V21" />
  </Icon>
);

export const PinIcon = () => (
  <Icon fill="currentColor" stroke="none">
    <path
      fillRule="evenodd"
      d="M12 1.5a8 8 0 0 0-8 8c0 5.6 8 13 8 13s8-7.4 8-13a8 8 0 0 0-8-8zm0 11a3 3 0 1 1 0-6 3 3 0 0 1 0 6z"
    />
  </Icon>
);

export const ArrowIcon = () => (
  <Icon>
    <path d="M4 12h16M13 5l7 7-7 7" />
  </Icon>
);

export const ShieldIcon = () => (
  <Icon>
    <path d="M12 22s8-3.5 8-10V5l-8-3-8 3v7c0 6.500 8 10 8 10z" />
    <path d="m8.500 11.500 2.500 2.500 4.500-4.500" />
  </Icon>
);

export const LeafIcon = () => (
  <Icon>
    <path d="M11 20A7 7 0 0 1 9.800 6.100C15.500 5 17 4.500 19 2c1 2 2 4.200 2 8 0 5.500-4.800 10-10 10Z" />
    <path d="M2 21c0-3 1.900-5.400 5.100-6C9.500 14.500 12 13 13 12" />
  </Icon>
);

export const MenuIcon = ({ open = false }: MenuIconProps) => (
  <Icon>
    <path d={open ? "M6 6l12 12M18 6 6 18" : "M4 6h16M4 12h16M4 18h16"} />
  </Icon>
);