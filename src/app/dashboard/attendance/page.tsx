import { AttendanceClient } from "@/components/dashboard/attendance-client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function AttendancePage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Attendance</h1>
        <p className="text-muted-foreground">
          Track member attendance for events and services.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Attendance Sessions</CardTitle>
          <CardDescription>
            Create a new session to start taking attendance. Select a session to view or edit it.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AttendanceClient />
        </CardContent>
      </Card>
    </div>
  );
}
