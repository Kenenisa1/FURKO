import { Link } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';

/**
 * Breadcrumb nav.
 * @param {Array}   items       - [{ label, to? }, ...] — do NOT include Dashboard root; it's auto-prepended.
 * @param {boolean} hideHome    - set true to suppress the auto Dashboard root (e.g. on DashboardPage itself).
 */
export default function Breadcrumb({ items, hideHome = false }) {
  const homeItem = { label: 'Dashboard', to: '/dashboard', isHome: true };
  const allItems = hideHome ? items : [homeItem, ...items];

  return (
    <nav className="flex items-center gap-1.5 text-sm text-gray-500 mb-4" aria-label="Breadcrumb">
      {allItems.map((item, i) => (
        <span key={i} className="flex items-center gap-1.5">
          {i > 0 && <ChevronRight className="w-3.5 h-3.5 text-gray-400" />}
          {item.to ? (
            <Link
              to={item.to}
              className="flex items-center gap-1 hover:text-[#1a6b3c] transition-colors"
            >
              {item.isHome && <Home className="w-3.5 h-3.5" />}
              {item.label}
            </Link>
          ) : (
            <span className="text-gray-800 font-medium">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
