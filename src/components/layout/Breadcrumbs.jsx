import { ChevronRight, House } from "lucide-react";
import { Link } from "react-router-dom";
import { usePermissions } from "../../context/PermissionContext";
import { hasPermission } from "../../utils/Permission";

import useNavigationRoute from "./useNavigationRoute";

export default function Breadcrumbs({ currentLabel }) {
  const { permissions } = usePermissions();
  const { route, dashboard } = useNavigationRoute();
  const trail = route === dashboard
    ? [dashboard]
    : [dashboard, route.parent, route.section, route].filter(Boolean);

  return (
    <nav aria-label="Breadcrumb" className="min-w-0 text-sm">
      <ol className="flex flex-wrap items-center gap-x-1 gap-y-1 text-gray-600 sm:gap-x-2">
        {trail.map(({ label, path, permission }, index) => {
          const current = index === trail.length - 1;
          const canLink = path && (!permission || hasPermission(permissions, permission));
          return (
            <li key={label} className="flex min-w-0 items-center gap-1 sm:gap-2">
              {index > 0 && <ChevronRight size={15} aria-hidden="true" className="shrink-0 text-gray-400" />}
              {current ? (
                <span aria-current="page" className="font-semibold text-gray-900 [overflow-wrap:anywhere]">{currentLabel || label}</span>
              ) : canLink ? (
                <Link to={path} className="flex items-center gap-2 hover:text-blue-700 hover:underline">
                  {index === 0 && <House size={16} aria-hidden="true" />}
                  <span className={index === 0 ? "sr-only sm:not-sr-only" : undefined}>{label}</span>
                </Link>
              ) : <span>{label}</span>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
