"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { authCopy } from "@/lib/copy/auth";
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

const ACCESS = [
  { href: "/login", label: authCopy.loginTitle },
  { href: "/register", label: authCopy.registerTitle },
] as const;

export function Navigation() {
  const pathname = usePathname();

  return (
    <nav aria-label={shellCopy.modules} className="rounded-lg border border-cs-text-primary/15 bg-cs-bg-surface">
      <p className="flex items-center gap-2 border-b border-cs-primary bg-cs-primary px-3 py-2 text-sm font-semibold text-cs-text-primary">
        <img src="/logo.png" alt="" width={40} height={40} className="size-10 rounded-md" />
        {shellCopy.brand}
      </p>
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
                  active ? "bg-cs-accent text-cs-text-primary" : "text-cs-text-primary"
                }`}
              >
                {module.label}
              </Link>
            </li>
          );
        })}
      </ul>
      <ul className="border-t border-cs-text-primary/15">
        {ACCESS.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              prefetch={false}
              scroll={false}
              aria-current={pathname === item.href ? "page" : undefined}
              className={`block px-3 py-3 text-base ${
                pathname === item.href ? "bg-cs-accent text-cs-text-primary" : "text-cs-text-primary"
              }`}
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
