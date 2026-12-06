"use client";

import { LogOut, Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import type { NavUser } from "@/components/layout/user-menu";
import { useLogout } from "@/components/layout/user-menu";
import { Button, buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { siteConfig, type NavItem } from "@/config/site";
import { isActiveLink } from "@/lib/nav";
import { cn } from "@/lib/utils";

export function MobileNav({ user }: { user: NavUser | null }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { logout, pending } = useLogout();
  const { login, register } = siteConfig.authNav;
  const { dashboard, admin } = siteConfig.accountNav;
  const close = () => setOpen(false);

  const links: NavItem[] = [
    ...siteConfig.mainNav,
    ...(user ? [dashboard] : []),
    ...(user?.isAdmin ? [admin] : []),
  ];

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label="Open menu"
          />
        }
      >
        <Menu />
      </SheetTrigger>
      <SheetContent side="right" className="w-72">
        <SheetHeader>
          <SheetTitle>{siteConfig.name}</SheetTitle>
        </SheetHeader>
        <nav aria-label="Mobile" className="flex flex-col gap-1 px-4">
          {links.map((item) => {
            const active = isActiveLink(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={close}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
                  active && "bg-muted text-foreground",
                )}
              >
                {item.title}
              </Link>
            );
          })}
        </nav>
        <Separator className="mx-4 w-auto" />
        {user ? (
          <div className="flex flex-col gap-3 px-4">
            <div className="min-w-0 px-1">
              <p className="truncate text-sm font-medium">{user.name}</p>
              <p className="truncate text-xs text-muted-foreground">
                {user.email}
              </p>
            </div>
            <Button
              variant="outline"
              size="lg"
              disabled={pending}
              onClick={logout}
            >
              <LogOut aria-hidden="true" />
              {pending ? "Logging out…" : "Log out"}
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-2 px-4">
            <Link
              href={login.href}
              onClick={close}
              className={buttonVariants({ variant: "outline", size: "lg" })}
            >
              {login.title}
            </Link>
            <Link
              href={register.href}
              onClick={close}
              className={buttonVariants({ size: "lg" })}
            >
              {register.title}
            </Link>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
