import { SendSmsForm } from "@/components/dashboard/send-sms-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function SendSingleSmsPage() {
  return (
    <div className="flex flex-col gap-6">
       <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Send Single SMS</h1>
        <p className="text-muted-foreground">
          Compose and send a message to a single member.
        </p>
      </div>
      <Card>
        <CardHeader className="md:p-6 p-4">
          <CardTitle>Compose Message</CardTitle>
          <CardDescription>Select a member from your contacts and write your message below.</CardDescription>
        </CardHeader>
        <CardContent className="md:p-6 p-4 pt-0">
            <SendSmsForm />
        </CardContent>
      </Card>
    </div>
  );
}
