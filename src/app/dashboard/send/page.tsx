import { SendSmsForm } from "@/components/dashboard/send-sms-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function SendSmsPage() {
  return (
    <div className="flex flex-col gap-6">
       <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Send SMS</h1>
        <p className="text-muted-foreground">
          Compose and broadcast your messages to individuals or groups.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Compose Message</CardTitle>
          <CardDescription>Choose a method and write your message below. The system is limited to 100 SMS at a time for this version.</CardDescription>
        </CardHeader>
        <CardContent>
            <SendSmsForm />
        </CardContent>
      </Card>
    </div>
  );
}
