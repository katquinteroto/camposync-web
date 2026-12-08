"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { shellCopy } from "@/lib/copy/shell";

const MODULES = [
  { href: "/", label: shellCopy.home },
  { href: "/governance", label: shellCopy.governance },
  { href: "/inventory", label: shellCopy.inventory },
  { href: "/operations", label: shellCopy.operations },
  { href: "/finance", label: shellCopy.finance },
  { href: "/sync", label: shellCopy.sync },
  { href: "/intelligence", label: shellCopy.intelligence },
] as const;

export function Navigation() {
  const pathname = usePathname();

  return (
    <nav aria-label={shellCopy.modules} className="rounded-lg border border-stone-300 bg-white">
      <p className="border-b border-stone-200 px-3 py-3 text-sm font-semibold">{shellCopy.brand}</p>
      <ul>
        {MODULES.map((module) => {
          const active =
            module.href === "/"
              ? pathname === "/"
              : pathname === module.href || pathname.startsWith(`${module.href}/`);
          return (
            <li key={module.href}>
              <Link
                href={module.href}
                prefetch={false}
                aria-current={active ? "page" : undefined}
                className={`block px-3 py-3 text-base ${
                  active ? "bg-stone-900 text-white" : "text-stone-900"
                }`}
              >
                {module.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
