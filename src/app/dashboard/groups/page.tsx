import { GroupsClient } from "@/components/dashboard/groups-client";

export default function GroupsPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Contact Groups</h1>
        <p className="text-muted-foreground">
          Organize your contacts into groups for easier bulk messaging.
        </p>
      </div>
      <GroupsClient />
    </div>
  );
}
