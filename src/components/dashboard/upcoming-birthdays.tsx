
"use client";

import { useFirestoreCollection } from "@/hooks/use-firestore-collection";
import type { Member } from "@/lib/types";
import { Cake, User } from "lucide-react";
import { SidebarGroup, SidebarGroupLabel, SidebarMenu, SidebarMenuItem, SidebarMenuButton } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { isWithinInterval, addDays, setYear, parseISO } from 'date-fns';
import Link from "next/link";
import { useSidebar } from "@/components/ui/sidebar";


function getUpcomingBirthdays(members: Member[]): Member[] {
  const today = new Date();
  const nextSevenDays = addDays(today, 7);
  
  return members.filter(member => {
    if (!member.dob) return false;
    const birthday = member.dob.toDate();
    const thisYearBirthday = setYear(birthday, today.getFullYear());

    if (isWithinInterval(thisYearBirthday, { start: today, end: nextSevenDays })) {
      return true;
    }
    
    // Check for birthdays at the beginning of next year if we are at the end of the current year
    if (today.getMonth() === 11) {
        const nextYearBirthday = setYear(birthday, today.getFullYear() + 1);
         if (isWithinInterval(nextYearBirthday, { start: today, end: nextSevenDays })) {
            return true;
        }
    }

    return false;
  }).sort((a,b) => a.dob.toDate().getMonth() - b.dob.toDate().getMonth() || a.dob.toDate().getDate() - b.dob.toDate().getDate());
}


export function UpcomingBirthdays() {
  const { data: members, loading } = useFirestoreCollection<Member>("members");
  const { setOpenMobile } = useSidebar();


  if (loading) {
      return (
          <SidebarGroup>
            <SidebarGroupLabel className="flex items-center gap-2">
                <Skeleton className="h-4 w-4" />
                <Skeleton className="h-4 w-20" />
            </SidebarGroupLabel>
             <SidebarMenu>
                <SidebarMenuItem>
                    <Skeleton className="h-7 w-full" />
                </SidebarMenuItem>
                <SidebarMenuItem>
                    <Skeleton className="h-7 w-full" />
                </SidebarMenuItem>
             </SidebarMenu>
          </SidebarGroup>
      )
  }

  const upcoming = getUpcomingBirthdays(members);

  return (
    <SidebarGroup>
      <SidebarGroupLabel className="flex items-center gap-2">
        <Cake /> Upcoming Birthdays
      </SidebarGroupLabel>
      <SidebarMenu>
        {upcoming.length > 0 ? (
            upcoming.map(member => (
                <SidebarMenuItem key={member.id}>
                    <Link href={`/dashboard/send/single?recipient=${encodeURIComponent(member.phone)}&name=${encodeURIComponent(member.firstName)}`}
                          onClick={() => setOpenMobile(false)}
                          className="w-full">
                        <SidebarMenuButton size="sm" className="justify-start w-full">
                            <User /> <span>{member.firstName} {member.lastName}</span>
                        </SidebarMenuButton>
                    </Link>
                </SidebarMenuItem>
            ))
        ) : (
             <SidebarMenuItem>
                <div className="px-2 py-1.5 text-xs text-muted-foreground">
                    No upcoming birthdays.
                </div>
            </SidebarMenuItem>
        )}
      </SidebarMenu>
    </SidebarGroup>
  );
}
