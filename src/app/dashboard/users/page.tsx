
import { UsersClient } from "@/components/dashboard/users-client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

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
            Add, edit, or remove users who can access this dashboard.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <UsersClient />
        </CardContent>
      </Card>
    </div>
  );
}
