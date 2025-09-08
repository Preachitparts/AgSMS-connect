import { ReportsClient } from "@/components/dashboard/reports-client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function ReportsPage() {
  return (
     <div className="flex flex-col gap-6">
       <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Delivery Reports</h1>
        <p className="text-muted-foreground">
          View the history of all sent SMS messages.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Sent Messages Log</CardTitle>
          <CardDescription>
            This log shows all messages sent from the system. Data is stored locally on your device.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ReportsClient />
        </CardContent>
      </Card>
    </div>
  );
}
