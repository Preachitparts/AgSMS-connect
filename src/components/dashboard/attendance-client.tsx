
"use client";

import { useState, useMemo } from "react";
import { useFirestoreCollection } from "@/hooks/use-firestore-collection";
import type { Member, AttendanceSession } from "@/lib/types";
import { Plus, Search, Check, ChevronLeft } from "lucide-react";
import { Timestamp } from "firebase/firestore";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "../ui/skeleton";

export function AttendanceClient() {
  const { toast } = useToast();
  const { data: members, loading: membersLoading } = useFirestoreCollection<Member>("members");
  const { 
    data: sessions, 
    addData: addSession, 
    updateData: updateSession,
    loading: sessionsLoading 
  } = useFirestoreCollection<AttendanceSession>("attendance");

  const [isSessionDialogOpen, setIsSessionDialogOpen] = useState(false);
  const [newSessionName, setNewSessionName] = useState("");
  const [selectedSession, setSelectedSession] = useState<AttendanceSession | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  const filteredMembers = useMemo(() => {
    if (!selectedSession) return [];
    return members.filter(member => 
        `${member.firstName} ${member.lastName}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
        member.phone.includes(searchTerm)
    );
  }, [members, selectedSession, searchTerm]);

  async function handleCreateSession() {
    if (!newSessionName.trim()) {
      toast({ variant: "destructive", title: "Session name is required." });
      return;
    }
    const newSession: Omit<AttendanceSession, 'id'|'createdAt'> = {
      name: newSessionName,
      date: Timestamp.now(),
      presentMemberIds: [],
    };
    await addSession(newSession as any);
    toast({ title: "Session Created", description: `Session "${newSessionName}" has been created.` });
    setNewSessionName("");
    setIsSessionDialogOpen(false);
  }

  async function handleAttendanceChange(memberId: string, isPresent: boolean) {
    if (!selectedSession) return;

    let updatedPresentIds;
    if (isPresent) {
      updatedPresentIds = [...selectedSession.presentMemberIds, memberId];
    } else {
      updatedPresentIds = selectedSession.presentMemberIds.filter(id => id !== memberId);
    }
    
    await updateSession(selectedSession.id!, { presentMemberIds: updatedPresentIds });
    setSelectedSession(prev => prev ? { ...prev, presentMemberIds: updatedPresentIds } : null);
  }

  if (membersLoading || sessionsLoading) {
    return <Skeleton className="h-40 w-full" />;
  }

  if (selectedSession) {
    const presentCount = selectedSession.presentMemberIds.length;
    const totalCount = members.length;

    return (
      <div className="space-y-4">
        <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" onClick={() => setSelectedSession(null)}>
                <ChevronLeft className="h-4 w-4" />
            </Button>
            <div>
                <h2 className="text-xl font-bold">{selectedSession.name}</h2>
                <p className="text-muted-foreground">
                {format(selectedSession.date.toDate(), "EEEE, dd MMMM yyyy")} - {presentCount} / {totalCount} members present
                </p>
            </div>
        </div>
        <div className="relative w-full md:max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
                placeholder="Search by name or phone..."
                className="pl-9 w-full"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
            />
        </div>
        <div className="rounded-md border">
            <Table>
                <TableHeader>
                <TableRow>
                    <TableHead className="w-[50px]">Present</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead className="hidden sm:table-cell">Phone</TableHead>
                </TableRow>
                </TableHeader>
                <TableBody>
                {filteredMembers.map((member) => (
                    <TableRow key={member.id}>
                    <TableCell>
                        <Checkbox
                        checked={selectedSession.presentMemberIds.includes(member.id!)}
                        onCheckedChange={(checked) => handleAttendanceChange(member.id!, !!checked)}
                        id={`att-${member.id}`}
                        />
                    </TableCell>
                    <TableCell className="font-medium">{member.firstName} {member.lastName}</TableCell>
                    <TableCell className="hidden sm:table-cell">{member.phone}</TableCell>
                    </TableRow>
                ))}
                </TableBody>
            </Table>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Dialog open={isSessionDialogOpen} onOpenChange={setIsSessionDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              New Session
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Attendance Session</DialogTitle>
              <DialogDescription>
                Enter a name for this session (e.g., "Sunday Service", "Mid-week Prayer").
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2">
                <label htmlFor="session-name" className="text-sm font-medium">Session Name</label>
                <Input
                    id="session-name"
                    value={newSessionName}
                    onChange={(e) => setNewSessionName(e.target.value)}
                    placeholder="e.g., Sunday Morning Service"
                />
            </div>
            <DialogFooter>
              <Button onClick={handleCreateSession}>Create Session</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

       <div className="rounded-md border">
        <Table>
            <TableHeader>
            <TableRow>
                <TableHead>Session Name</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Attendance</TableHead>
            </TableRow>
            </TableHeader>
            <TableBody>
            {sessions.length > 0 ? (
                sessions.map((session) => (
                <TableRow key={session.id} className="cursor-pointer" onClick={() => setSelectedSession(session)}>
                    <TableCell className="font-medium">{session.name}</TableCell>
                    <TableCell>{format(session.date.toDate(), "dd MMM yyyy")}</TableCell>
                    <TableCell className="text-right">{session.presentMemberIds.length} / {members.length}</TableCell>
                </TableRow>
                ))
            ) : (
                <TableRow>
                <TableCell colSpan={3} className="h-24 text-center">
                    No sessions created yet.
                </TableCell>
                </TableRow>
            )}
            </TableBody>
        </Table>
      </div>
    </div>
  );
}
