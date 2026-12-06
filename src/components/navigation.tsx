"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const MODULES = [
  { href: "/", label: "Inicio" },
  { href: "/sync", label: "Sincronización" },
  { href: "/governance", label: "Gobierno" },
  { href: "/inventory", label: "Inventario" },
  { href: "/operations", label: "Operación" },
  { href: "/finance", label: "Finanzas" },
  { href: "/intelligence", label: "Inteligencia" },
] as const;

export function Navigation() {
  const pathname = usePathname();

  return (
    <nav aria-label="Módulos" className="rounded-lg border border-stone-300 bg-white">
      <p className="border-b border-stone-200 px-3 py-3 text-sm font-semibold">
        CampoSync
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
