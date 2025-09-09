
import { UpcomingBirthdaysClient } from "@/components/dashboard/upcoming-birthdays-client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function BirthdaysPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Upcoming Birthdays</h1>
        <p className="text-muted-foreground">
          Here are the members with birthdays in the next 7 days.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Birthday List</CardTitle>
          <CardDescription>
            Send a birthday wish to your members.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <UpcomingBirthdaysClient />
        </CardContent>
      </Card>
    </div>
  );
}
