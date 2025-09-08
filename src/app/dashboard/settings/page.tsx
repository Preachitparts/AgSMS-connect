import { SettingsForm } from "@/components/dashboard/settings-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ShieldWarning } from "lucide-react";

export default function SettingsPage() {
  return (
    <div className="flex flex-col gap-6">
       <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Settings</h1>
        <p className="text-muted-foreground">
          Manage your Hubtel API credentials here.
        </p>
      </div>

       <Alert variant="destructive">
        <ShieldWarning className="h-4 w-4" />
        <AlertTitle>Security Warning</AlertTitle>
        <AlertDescription>
            Your API credentials are stored in your browser's local storage. This is not secure for sensitive data. Please ensure you are using a secure, private device. Do not use this on a shared or public computer.
        </AlertDescription>
      </Alert>

      <Card>
        <CardHeader>
          <CardTitle>Hubtel API Configuration</CardTitle>
          <CardDescription>
            Enter your Client ID, Client Secret, and Sender ID from your Hubtel account. These are required to send SMS.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SettingsForm />
        </CardContent>
      </Card>
    </div>
  );
}
