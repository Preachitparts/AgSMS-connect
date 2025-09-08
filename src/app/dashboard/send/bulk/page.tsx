import { SendBulkSmsForm } from "@/components/dashboard/send-bulk-sms-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function SendBulkSmsPage() {
  return (
    <div className="flex flex-col gap-6">
       <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Send Bulk SMS</h1>
        <p className="text-muted-foreground">
          Broadcast a message to an entire contact group.
        </p>
      </div>
      <Card>
        <CardHeader className="md:p-6 p-4">
          <CardTitle>Compose Bulk Message</CardTitle>
          <CardDescription>Select a group to send your message to. The system is limited to 100 recipients per bulk message.</CardDescription>
        </CardHeader>
        <CardContent className="md:p-6 p-4 pt-0">
            <SendBulkSmsForm />
        </CardContent>
      </Card>
    </div>
  );
}
