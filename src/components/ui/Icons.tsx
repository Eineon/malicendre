import type { SVGProps } from "react";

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

/**
 * 荆棘玫瑰与盘蛇龙纹章。
 * 主结构取 currentColor（做旧鎏金），花瓣取 --emblem-petal（绯红丝绒），
 * 视觉层级可通过 CSS 进一步微调。
 */
export function Emblem({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      {/* 顶部余烬星芒 */}
      <path
        className="emblem-star"
        d="M32 3.5l1.55 4.45L38 9.5l-4.45 1.55L32 15.5l-1.55-4.45L26 9.5l4.45-1.55L32 3.5Z"
        fill="currentColor"
      />
      {/* 外圈细环 */}
      <circle
        cx="32"
        cy="34"
        r="22.5"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeOpacity="0.45"
      />
      {/* 交错荆棘藤环 */}
      <path
        d="M32 58.5C18 56.5 8.5 46 8.5 33.5c0-8.6 4.4-16.4 11.4-21"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M32 58.5C46 56.5 55.5 46 55.5 33.5c0-8.6-4.4-16.4-11.4-21"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      {/* 棘刺 */}
      <path
        d="M11.2 43.2l-3.8 1.6 2.5-4.1M9.2 29.8l-3.9-1.1 3.7-2M15.4 18.2l-2.6-3.3 4.2.9M52.8 43.2l3.8 1.6-2.5-4.1M54.8 29.8l3.9-1.1-3.7-2M48.6 18.2l2.6-3.3-4.2.9M21.8 54.4l-1.9 3.6 4.2-2M42.2 54.4l1.9 3.6-4.2-2"
        fill="currentColor"
      />
      {/* 底部托叶 / 展开双瓣 */}
      <path
        className="emblem-petal"
        d="M32 49c-4.5-3.2-10.5-3.8-14.2-.8 2.6 4.4 8.5 6.8 14.2 5.2 5.7 1.6 11.6-.8 14.2-5.2-3.7-3-9.7-2.4-14.2.8Z"
        fill="var(--emblem-petal, currentColor)"
      />
      {/* 绯红哥特玫瑰主体（外瓣 + 内瓣 + 花心） */}
      <path
        className="emblem-petal"
        d="M32 23.5c-4.6 1.4-8.4 5.2-8.8 10.2-.3 3.7 1.6 7.5 4.8 9.6-1.4-3.3-.6-7.6 1.8-10.4 2.1-2.4 4.8-3.8 6.4-4.2-1.2-2.6-2.6-4.3-4.2-5.2Z"
        fill="var(--emblem-petal, currentColor)"
      />
      <path
        className="emblem-petal"
        d="M32 23.5c4.6 1.4 8.4 5.2 8.8 10.2.3 3.7-1.6 7.5-4.8 9.6 1.4-3.3.6-7.6-1.8-10.4-2.1-2.4-4.8-3.8-6.4-4.2 1.2-2.6 2.6-4.3 4.2-5.2Z"
        fill="var(--emblem-petal, currentColor)"
        fillOpacity="0.82"
      />
      <path
        className="emblem-petal"
        d="M32 27.6c-2.9 1.6-4.6 4.7-4.1 7.9.5 3.1 2.9 5.5 4.1 6.4 1.2-.9 3.6-3.3 4.1-6.4.5-3.2-1.2-6.3-4.1-7.9Z"
        fill="var(--emblem-petal-core, var(--emblem-petal, currentColor))"
        stroke="currentColor"
        strokeWidth="0.9"
      />
      {/* 盘绕花茎的蛇龙身躯（带细微 S 韵律） */}
      <path
        d="M27.8 55.2c-6.8-3.4-11.2-9.6-10.6-16.8.6-7.6 6.8-12.6 14.4-14.2 6.8-1.4 11.4-4.8 11.6-9.2"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M36.2 55.2c5.4-2.8 9.4-7.8 10.4-13.8"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeOpacity="0.78"
      />
      {/* 右上方扬首回望的龙蛇头与双角 */}
      <path
        d="M43.2 15.2c-1.8-1.8-5.1-2-7.8-.6l2.4 1.9-2.2 1.3c2.4 1.5 5.4 1.4 7.6-.2l1.6-1.2-1.6-1.2Z"
        fill="currentColor"
      />
      {/* 龙角/棘冠 */}
      <path
        d="M42.1 13.7l3.1-3.3M43.6 14.8l4-1.4"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      {/* 花瓣散落点缀 */}
      <path
        className="emblem-petal"
        d="M17.2 26.5c1.8-.9 3.6-.3 4.1 1.2-1.7 1.3-3.5.7-4.1-1.2ZM47.8 39.2c-1.6-1.1-3.4-.7-4.2.7 1.5 1.5 3.3 1.1 4.2-.7Z"
        fill="var(--emblem-petal, currentColor)"
      />
      {/* 中心花芯金点 */}
      <circle cx="32" cy="35" r="1.45" fill="currentColor" />
    </svg>
  );
}
