import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

function iconProps(props: IconProps): IconProps {
  return {
    width: 18,
    height: 18,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
    focusable: false,
    ...props,
  };
}

export function SearchIcon(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <circle cx="11" cy="11" r="7" />
      <path d="m16.5 16.5 4 4" />
    </svg>
  );
}

export function MenuIcon(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  );
}

export function SunIcon(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.66 6.34l1.41-1.41" />
    </svg>
  );
}

export function MoonIcon(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5 8.5 8.5 0 1 0 20.5 14.5Z" />
    </svg>
  );
}

const BODY =
  "M18.4 16.0L18.5 16.2L18.6 16.4L18.6 16.6L18.7 16.8L18.7 17.1L18.7 17.3L18.6 17.5L18.6 17.8L18.5 18.0L18.4 18.3L18.3 18.5L18.2 18.8L18.0 19.0L17.8 19.3L17.6 19.5L17.4 19.7L17.2 19.9L16.9 20.0L16.6 20.2L16.3 20.3L16.0 20.4L15.6 20.5L15.3 20.6L14.9 20.6L14.5 20.6L14.1 20.6L13.8 20.5L13.4 20.4L13.0 20.3L12.6 20.1L12.2 19.9L11.9 19.7L11.5 19.4L11.2 19.2L10.9 18.8L10.6 18.5L10.3 18.1L10.1 17.7L9.9 17.3L9.7 16.8L9.6 16.4L9.4 15.9L9.4 15.4L9.3 14.9L9.3 14.3L9.4 13.8L9.5 13.3L9.6 12.7L9.8 12.2L10.0 11.7L10.3 11.2L10.6 10.7L10.9 10.2L11.3 9.8L11.7 9.4L12.2 9.0L12.7 8.6L13.2 8.3L13.8 8.0L14.4 7.7L15.0 7.5L15.6 7.4L16.3 7.3L16.9 7.2L17.6 7.2L18.3 7.2L19.0 7.3L19.7 7.5L20.3 7.7L21.0 7.9L21.7 8.3L22.3 8.6L22.9 9.0L23.5 9.5L24.0 10.0L24.6 10.6L25.0 11.2L25.5 11.9L25.9 12.5L26.2 13.3L26.5 14.0L26.7 14.8L26.9 15.6L27.0 16.4L27.0 17.3L27.0 18.1L26.9 19.0L26.8 19.8L26.5 20.6L26.2 21.5L25.9 22.3L25.5 23.1L25.0 23.8L24.5 24.6L23.9 25.3L23.2 25.9L21.4 23.4L21.9 23.0L22.4 22.5L22.8 21.9L23.2 21.3L23.5 20.8L23.8 20.1L24.0 19.5L24.2 18.9L24.3 18.3L24.4 17.6L24.4 17.0L24.4 16.3L24.3 15.7L24.2 15.1L24.0 14.5L23.8 13.9L23.6 13.3L23.3 12.8L23.0 12.3L22.6 11.8L22.2 11.4L21.8 11.0L21.4 10.6L20.9 10.2L20.4 9.9L19.9 9.7L19.4 9.5L18.9 9.3L18.3 9.2L17.8 9.1L17.3 9.0L16.7 9.0L16.2 9.0L15.7 9.1L15.2 9.2L14.7 9.4L14.2 9.6L13.8 9.8L13.3 10.0L12.9 10.3L12.5 10.6L12.2 11.0L11.9 11.3L11.6 11.7L11.3 12.1L11.1 12.5L10.9 12.9L10.7 13.3L10.6 13.8L10.5 14.2L10.5 14.6L10.5 15.0L10.5 15.5L10.5 15.9L10.6 16.3L10.7 16.7L10.9 17.1L11.0 17.4L11.2 17.8L11.4 18.1L11.7 18.4L11.9 18.7L12.2 18.9L12.5 19.2L12.8 19.4L13.1 19.6L13.4 19.7L13.7 19.8L14.0 19.9L14.4 20.0L14.7 20.0L15.0 20.0L15.3 20.0L15.7 20.0L16.0 19.9L16.3 19.9L16.5 19.7L16.8 19.6L17.0 19.5L17.3 19.3L17.5 19.1L17.7 19.0L17.9 18.8L18.0 18.6L18.1 18.3L18.3 18.1L18.3 17.9L18.4 17.7L18.5 17.4L18.5 17.2L18.5 17.0L18.5 16.8L18.5 16.6L18.4 16.4L18.4 16.2L18.3 16.0Z";

const HEAD =
  "M22.6 22.8L20.2 23.9L18.5 26.0L18.2 27.1L19.7 26.8L19.4 27.6L20.7 27.6L22.4 26.8L24.3 25.4ZM20.9 26.1A0.5 0.5 0 1 0 19.9 26.1A0.5 0.5 0 1 0 20.9 26.1Z";

/**
 * 盘蛇徽标。单色 currentColor，随主题取强调色。
 * 图形本身不承载语义，使用处的链接/标题已经给出书名。
 */
export function Emblem({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 32 32"
      aria-hidden="true"
      focusable="false"
    >
      <path d={BODY} fill="currentColor" />
      <path d={HEAD} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}
