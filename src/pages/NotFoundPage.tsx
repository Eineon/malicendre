import { useEffect } from "react";
import { Link } from "react-router-dom";
import { nav } from "virtual:malicendre-content";
import { flattenPages } from "../lib/routing/nav";
import { SITE_NAME } from "../lib/site";

export function NotFoundPage() {
  const home = flattenPages(nav)[0]?.path ?? "/";

  useEffect(() => {
    document.title = `页面不存在 · ${SITE_NAME}`;
    return () => {
      document.title = SITE_NAME;
    };
  }, []);

  return (
    <div className="not-found">
      <p className="not-found-code">404</p>
      <h1>页面不存在</h1>
      <p>
        这个地址没有对应的规则页面。可能是链接拼写有误，或者该页面在生产构建中被标记为草稿。
      </p>
      <p>
        <Link className="text-link" to={home}>
          返回本书第一页
        </Link>
      </p>
    </div>
  );
}
