import { useId, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

function iconProps(props: IconProps): IconProps {
  return {
    width: 18,
    height: 18,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.65,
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
      <path d="M4 7h16M4 12h16M4 18h16" />
    </svg>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="m16.5 16.5 4 4M18 6 6 18" />
    </svg>
  );
}

export function ChevronIcon(props: IconProps) {
  return (
    <svg {...iconProps({ width: 12, height: 12, strokeWidth: 2, ...props })}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export function SunIcon(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.42 1.42M17.66 18.34l1.41-1.41" />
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

/**
 * 荆棘王冠玫瑰窗圆章。
 * 氧化暗金、凝血红与黑珐琅底都自带渐变，不随主题变量变化；
 * 渐变 id 用 useId 隔离，避免同页多处渲染时互相覆盖。
 */
export function Emblem({ className }: { className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const gold = `emblem-gold-${uid}`;
  const goldDeep = `emblem-gold-deep-${uid}`;
  const blood = `emblem-blood-${uid}`;
  const leaf = `emblem-leaf-${uid}`;
  const drip = `emblem-drip-${uid}`;

  return (
    <svg
      className={className}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient
          id={gold}
          x1="14"
          y1="6"
          x2="50"
          y2="60"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" stopColor="#c49e5c" />
          <stop offset="0.5" stopColor="#8d6b3a" />
          <stop offset="1" stopColor="#5e4422" />
        </linearGradient>
        <linearGradient
          id={goldDeep}
          x1="6"
          y1="22"
          x2="58"
          y2="54"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" stopColor="#a07c44" />
          <stop offset="1" stopColor="#483218" />
        </linearGradient>
        <linearGradient
          id={blood}
          x1="26"
          y1="26"
          x2="38"
          y2="46"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" stopColor="#cc3349" />
          <stop offset="0.5" stopColor="#93202f" />
          <stop offset="1" stopColor="#4a0c16" />
        </linearGradient>
        <linearGradient
          id={leaf}
          x1="18"
          y1="30"
          x2="34"
          y2="52"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" stopColor="#a8844a" />
          <stop offset="1" stopColor="#4c361a" />
        </linearGradient>
        <linearGradient
          id={drip}
          x1="32"
          y1="48"
          x2="32"
          y2="56"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" stopColor="#8e2030" />
          <stop offset="1" stopColor="#3a0a12" />
        </linearGradient>
      </defs>

      {/* 顶部锐利小王冠 */}
      <path
        fill={`url(#${gold})`}
        d="M22.6 18 23.6 9.6 28 13.2 32 4.2 36 13.2 40.4 9.6 41.4 18Z"
      />

      {/* 两侧对称棘羽披风叶饰 */}
      <g fill={`url(#${goldDeep})`}>
        <path d="M18.5 25C11.5 23.5 6 26.5 3.4 32 7 29.4 10.5 29.6 15.5 32Z" />
        <path d="M16.5 33.5C10 33.5 5.5 37 3.8 43.2 7.4 39.8 10.8 39.2 15.8 40.6Z" />
        <path d="M18.5 42.5C13.5 44.5 10.6 48.2 10.2 53.6 12.4 50 14.8 48.2 18.6 48.2Z" />
        <path d="M45.5 25c7-1.5 12.5 1.5 15.1 7-3.6-2.6-7.1-2.4-12.1 0Z" />
        <path d="M47.5 33.5c6.5 0 11 3.5 12.7 9.7-3.6-3.4-7-4-12-2.6Z" />
        <path d="M45.5 42.5c5 2 7.9 5.7 8.3 11.1-2.2-3.6-4.6-5.4-8.4-5.4Z" />
      </g>

      {/* 尖拱玫瑰窗黑珐琅底 */}
      <path
        fill="#10090c"
        d="M32 15.5C22.5 20.5 15.5 28 14.6 37.5c-.9 7.6 4.6 13.8 13.6 18.2L32 58.4l3.8-2.7c9-4.4 14.5-10.6 13.6-18.2C48.5 28 41.5 20.5 32 15.5Z"
      />
      {/* 暗金卷叶托：两片卷叶自盾尖托起宝石 */}
      <g fill={`url(#${leaf})`}>
        <path d="M31.2 51.6C25.8 50.6 20.6 46.2 19.4 39.6 18.8 36.4 19.6 33.8 21.4 32.4 21.8 34.6 22.2 36.8 22.8 38.8 24.2 44 27.6 47.8 31.2 49.4Z" />
        <circle cx="21.9" cy="31.5" r="1.9" />
        <path d="M32.8 51.6C38.2 50.6 43.4 46.2 44.6 39.6 45.2 36.4 44.4 33.8 42.6 32.4 42.2 34.6 41.8 36.8 41.2 38.8 39.8 44 36.4 47.8 32.8 49.4Z" />
        <circle cx="42.1" cy="31.5" r="1.9" />
      </g>
      <path
        fill="none"
        stroke="#2b1c0c"
        strokeOpacity="0.5"
        strokeWidth="0.7"
        d="M30 50.4C25.4 48.8 21.6 44.4 20.6 38.6M34 50.4c4.6-1.6 8.4-6 9.4-11.8"
      />

      {/* 自宝石下尖滴向盾尖的血痕 */}
      <path
        fill={`url(#${drip})`}
        d="M31.4 48.6c.1 2.2-.2 3.6-.8 4.8-.4.8 0 2.2 1.4 2.2s1.8-1.4 1.4-2.2c-.6-1.2-.9-2.6-.8-4.8Z"
      />

      {/* 暗金浮雕外框 */}
      <path
        fill="none"
        stroke={`url(#${gold})`}
        strokeWidth="2.8"
        strokeLinejoin="miter"
        strokeMiterlimit="6"
        d="M32 15.5C22.5 20.5 15.5 28 14.6 37.5c-.9 7.6 4.6 13.8 13.6 18.2L32 58.4l3.8-2.7c9-4.4 14.5-10.6 13.6-18.2C48.5 28 41.5 20.5 32 15.5Z"
      />

      {/* 暗酒红切面宝石 */}
      <path fill={`url(#${gold})`} d="M32 22.4 41.6 35 32 48.6 22.4 35Z" />
      <path
        fill={`url(#${blood})`}
        d="M32 25.4 38.8 35 32 45.6 25.2 35Z"
      />
      <path fill="#12060a" fillOpacity="0.4" d="M32 25.4 38.8 35 32 45.6Z" />
      <path
        fill="#d64d66"
        fillOpacity="0.2"
        d="M32 25.4 25.2 35 32 35Z"
      />
      <path
        fill="none"
        stroke="#2b1c0c"
        strokeOpacity="0.55"
        strokeWidth="0.8"
        d="M32 25.4V45.6M25.2 35h13.6"
      />
      <path
        fill="none"
        stroke="#d6e0ea"
        strokeOpacity="0.46"
        strokeWidth="0.9"
        strokeLinecap="round"
        d="M27.6 33.6 31.2 28.2"
      />

      {/* 底部垂坠矛锋 */}
      <path fill={`url(#${gold})`} d="M32 57.2 34.2 60.2 32 63.2 29.8 60.2Z" />
    </svg>
  );
}
