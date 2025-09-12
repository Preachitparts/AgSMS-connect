
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Send, FileText, Settings, Users, FolderKanban, MessageSquare, PenSquare, Cake, CalendarCheck, FileSignature, UserCog } from "lucide-react";

import {
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  useSidebar,
} from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/dashboard/send/single", icon: MessageSquare, label: "Single SMS" },
  { href: "/dashboard/send/bulk", icon: Send, label: "Bulk SMS" },
  { href: "/dashboard/send/manual", icon: PenSquare, label: "Manual SMS" },
  { href: "/dashboard/letter", icon: FileSignature, label: "Create Letter" },
  { href: "/dashboard/reports", icon: FileText, label: "Reports" },
  { href: "/dashboard/attendance", icon: CalendarCheck, label: "Attendance" },
  { href: "/dashboard/birthdays", icon: Cake, label: "Birthdays" },
  { href: "/dashboard/groups", icon: FolderKanban, label: "Groups" },
  { href: "/dashboard/members", icon: Users, label: "Members" },
  { href: "/dashboard/users", icon: UserCog, label: "Users" },
  { href: "/dashboard/settings", icon: Settings, label: "Settings" },
];

export function MainNav({ className, ...props }: React.HTMLAttributes<HTMLElement>) {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();

  const handleLinkClick = () => {
    setOpenMobile(false);
  };

  const isActive = (href: string) => {
    // For the main dashboard, we want an exact match.
    if (href === "/dashboard") {
      return pathname === href;
    }
    // For send links, require an exact match to prevent multiple active links
    if (href.startsWith("/dashboard/send/")) {
        return pathname === href;
    }
    // For all other main links, we check if the path starts with the href.
    // This handles nested routes correctly.
    return pathname.startsWith(href);
  };


  return (
    <nav className={cn("flex flex-col", className)} {...props}>
      <SidebarMenu>
        {navItems.map((item) => (
          <SidebarMenuItem key={item.href}>
            <Link href={item.href}>
              <SidebarMenuButton
                isActive={isActive(item.href)}
                tooltip={item.label}
                onClick={handleLinkClick}
              >
                <item.icon />
                <span>{item.label}</span>
              </SidebarMenuButton>
            </Link>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </nav>
  );
}
