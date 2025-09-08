import { SendManualSmsForm } from "@/components/dashboard/send-manual-sms-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function SendManualSmsPage() {
  return (
    <div className="flex flex-col gap-6">
       <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Send Manual SMS</h1>
        <p className="text-muted-foreground">
          Manually enter phone numbers to send a message.
        </p>
      </div>
      <Card>
        <CardHeader className="md:p-6 p-4">
          <CardTitle>Compose Manual Message</CardTitle>
          <CardDescription>Enter phone numbers separated by commas. The system is limited to 100 recipients per message.</CardDescription>
        </CardHeader>
        <CardContent className="md:p-6 p-4 pt-0">
            <SendManualSmsForm />
        </CardContent>
      </Card>
    </div>
  );
}
