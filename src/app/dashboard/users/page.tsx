
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Users } from "lucide-react";

export default function UsersPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Users & Permissions</h1>
        <p className="text-muted-foreground">
          Manage user accounts and their roles within the application.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>User Management</CardTitle>
          <CardDescription>
            This feature is not yet implemented.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center text-center gap-4 py-16">
            <Users className="w-16 h-16 text-muted-foreground/50"/>
            <h3 className="font-semibold">Coming Soon</h3>
            <p className="text-muted-foreground max-w-sm">
                The ability to add multiple users with different roles and permissions is planned for a future update.
            </p>
        </CardContent>
      </Card>
    </div>
  );
}
