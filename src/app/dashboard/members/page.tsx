import { MembersClient } from "@/components/dashboard/members-client";

export default function MembersPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Members</h1>
        <p className="text-muted-foreground">
          Manage all your contacts in one place.
        </p>
      </div>
      <MembersClient />
    </div>
  );
}
