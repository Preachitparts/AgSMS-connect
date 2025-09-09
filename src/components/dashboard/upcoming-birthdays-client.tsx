
"use client";

import { useFirestoreCollection } from "@/hooks/use-firestore-collection";
import type { Member } from "@/lib/types";
import { Cake, User, FileWarning, Gift } from "lucide-react";
import { isWithinInterval, addDays, setYear, parseISO, format } from 'date-fns';
import { Button } from "../ui/button";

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
  }).sort((a,b) => {
      const aDate = a.dob.toDate();
      const bDate = b.dob.toDate();
      const aBirthday = setYear(aDate, today.getFullYear());
      const bBirthday = setYear(bDate, today.getFullYear());

      if (aBirthday < today) setYear(aBirthday, today.getFullYear() + 1);
      if (bBirthday < today) setYear(bBirthday, today.getFullYear() + 1);

      return aBirthday.getTime() - bBirthday.getTime();
  });
}


export function UpcomingBirthdaysClient() {
  const { data: members, loading } = useFirestoreCollection<Member>("members");

  if (loading) {
      return <div>Loading birthdays...</div>
  }

  const upcoming = getUpcomingBirthdays(members);

  if (upcoming.length === 0) {
    return (
        <div className="flex flex-col items-center justify-center text-center gap-4 py-16">
            <FileWarning className="w-16 h-16 text-muted-foreground/50"/>
            <h3 className="font-semibold">No Upcoming Birthdays</h3>
            <p className="text-muted-foreground">There are no member birthdays in the next 7 days.</p>
        </div>
    )
  }

  return (
    <div className="space-y-4">
        {upcoming.map(member => (
            <div key={member.id} className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center gap-4">
                    <div className="p-3 rounded-full bg-primary/10 text-primary">
                        <Gift className="h-6 w-6"/>
                    </div>
                    <div>
                        <p className="font-semibold">{member.firstName} {member.lastName}</p>
                        <p className="text-sm text-muted-foreground">
                            Birthday on {format(member.dob.toDate(), "MMMM dd")}
                        </p>
                    </div>
                </div>
                <Button>Send Wish</Button>
            </div>
        ))}
    </div>
  );
}

