
import { SettingsClient } from "@/components/dashboard/settings-client";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ShieldAlert } from "lucide-react";

export default function SettingsPage() {
  return (
    <div className="flex flex-col gap-6">
       <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Settings</h1>
        <p className="text-muted-foreground">
          Manage your account, API credentials, and application preferences.
        </p>
      </div>

       <Alert>
        <ShieldAlert className="h-4 w-4" />
        <AlertTitle>Secure Credential Storage</AlertTitle>
        <AlertDescription>
            Your API credentials and other settings are stored securely in your Firestore database and are not exposed on the client-side.
        </AlertDescription>
      </Alert>

      <SettingsClient />
    </div>
  );
}
