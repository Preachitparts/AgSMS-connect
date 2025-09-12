
"use client";

import { useState, useMemo } from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { useFirestoreCollection, useFirestoreDocument } from "@/hooks/use-firestore-collection";
import type { Member, AttendanceSession, HubtelSettings } from "@/lib/types";
import { Plus, Search, Check, ChevronLeft, MoreHorizontal, Edit, Trash2, FileDown } from "lucide-react";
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  const { data: sessions, addData: addSession, updateData: updateSession, deleteData: deleteSession, loading: sessionsLoading } = useFirestoreCollection<AttendanceSession>("attendance");
  const { data: settings, loading: settingsLoading } = useFirestoreDocument<HubtelSettings>("settings", "hubtel-credentials");

  const [isSessionDialogOpen, setIsSessionDialogOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<AttendanceSession | null>(null);
  const [sessionName, setSessionName] = useState("");
  const [selectedSession, setSelectedSession] = useState<AttendanceSession | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  const filteredMembers = useMemo(() => {
    if (!selectedSession) return [];
    return members.filter(member => 
        `${member.firstName} ${member.lastName}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
        member.phone.includes(searchTerm)
    );
  }, [members, selectedSession, searchTerm]);

  function handleOpenNewSessionDialog() {
    setEditingSession(null);
    setSessionName("");
    setIsSessionDialogOpen(true);
  }

  function handleOpenEditSessionDialog(session: AttendanceSession) {
    setEditingSession(session);
    setSessionName(session.name);
    setIsSessionDialogOpen(true);
  }

  async function handleSessionSubmit() {
    if (!sessionName.trim()) {
      toast({ variant: "destructive", title: "Session name is required." });
      return;
    }

    if (editingSession) {
      await updateSession(editingSession.id!, { name: sessionName });
      toast({ title: "Session Updated", description: `Session "${sessionName}" has been updated.` });
    } else {
      const newSession: Omit<AttendanceSession, 'id'|'createdAt'> = {
        name: sessionName,
        date: Timestamp.now(),
        presentMemberIds: [],
      };
      await addSession(newSession as any);
      toast({ title: "Session Created", description: `Session "${sessionName}" has been created.` });
    }
    setSessionName("");
    setEditingSession(null);
    setIsSessionDialogOpen(false);
  }
  
  async function handleDeleteSession(sessionId: string) {
      await deleteSession(sessionId);
      toast({ title: "Session Deleted" });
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
    // Optimistically update UI
    setSelectedSession(prev => prev ? { ...prev, presentMemberIds: updatedPresentIds } : null);
  }

  const handleDownload = async (format: "pdf" | "csv", session: AttendanceSession) => {
    const presentMembers = members.filter(m => session.presentMemberIds.includes(m.id!));
    const dataToExport = presentMembers.map(m => ({
      Name: `${m.firstName} ${m.lastName}`,
      Phone: m.phone,
      Gender: m.gender,
      Location: m.location,
    }));

    if (format === "csv") {
      const worksheet = XLSX.utils.json_to_sheet(dataToExport);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Attendance");
      XLSX.writeFile(workbook, `attendance_${session.name}.csv`);
    } else {
        const doc = new jsPDF();
        
        // Letterhead
        const hasLetterhead = settings?.churchName;
        if (hasLetterhead) {
          if (settings.churchLogoUrl) {
              try {
                const response = await fetch(settings.churchLogoUrl);
                const blob = await response.blob();
                const reader = new FileReader();
                await new Promise<void>((resolve, reject) => {
                    reader.onload = () => {
                        doc.addImage(reader.result as string, 'PNG', 15, 15, 30, 30);
                        resolve();
                    };
                    reader.onerror = reject;
                    reader.readAsDataURL(blob);
                });
              } catch (e) { console.error("Error loading logo for PDF", e); }
          }
          doc.setFontSize(18);
          doc.text(settings.churchName!, 50, 25);
          doc.setFontSize(10);
          doc.text(settings.churchLocation!, 50, 32);
          doc.text(`${settings.churchEmail} | ${settings.churchPhone}`, 50, 39);
          doc.line(15, 50, 195, 50);
        }

        const startY = hasLetterhead ? 60 : 20;
        doc.setFontSize(14);
        doc.text(`Attendance Report: ${session.name}`, 15, startY);
        doc.setFontSize(10);
        doc.text(`Date: ${format(session.date.toDate(), "dd MMMM, yyyy")}`, 15, startY + 7);
        doc.text(`Total Present: ${presentMembers.length}`, 15, startY + 14);

        autoTable(doc, {
            head: [['Name', 'Phone', 'Gender', 'Location']],
            body: dataToExport.map(Object.values),
            startY: startY + 20,
        });
        doc.save(`attendance_${session.name}.pdf`);
    }
  }

  if (membersLoading || sessionsLoading || settingsLoading) {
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
                {filteredMembers.length === 0 && (
                     <TableRow>
                        <TableCell colSpan={3} className="h-24 text-center">
                            No members found.
                        </TableCell>
                    </TableRow>
                )}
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
            <Button onClick={handleOpenNewSessionDialog}>
              <Plus className="mr-2 h-4 w-4" />
              New Session
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingSession ? 'Edit Session' : 'Create New Session'}</DialogTitle>
              <DialogDescription>
                {editingSession ? 'Update the name for this session.' : 'Enter a name for this session (e.g., "Sunday Service").'}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2">
                <label htmlFor="session-name" className="text-sm font-medium">Session Name</label>
                <Input
                    id="session-name"
                    value={sessionName}
                    onChange={(e) => setSessionName(e.target.value)}
                    placeholder="e.g., Sunday Morning Service"
                />
            </div>
            <DialogFooter>
              <Button onClick={handleSessionSubmit}>{editingSession ? 'Save Changes' : 'Create Session'}</Button>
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
                <TableHead className="hidden sm:table-cell text-right">Attendance</TableHead>
                <TableHead className="text-right">Actions</TableHead>
            </TableRow>
            </TableHeader>
            <TableBody>
            {sessions.length > 0 ? (
                sessions.map((session) => (
                <TableRow key={session.id}>
                    <TableCell className="font-medium cursor-pointer" onClick={() => setSelectedSession(session)}>{session.name}</TableCell>
                    <TableCell className="cursor-pointer" onClick={() => setSelectedSession(session)}>{format(session.date.toDate(), "dd MMM yyyy")}</TableCell>
                    <TableCell className="hidden sm:table-cell text-right cursor-pointer" onClick={() => setSelectedSession(session)}>{session.presentMemberIds.length} / {members.length}</TableCell>
                    <TableCell className="text-right">
                        <AlertDialog>
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon">
                                        <MoreHorizontal className="h-4 w-4" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={() => handleOpenEditSessionDialog(session)}>
                                        <Edit className="mr-2 h-4 w-4" />
                                        Edit
                                    </DropdownMenuItem>
                                     <DropdownMenuItem onSelect={(e) => e.preventDefault()} onClick={() => handleDownload('pdf', session)}>
                                        <FileDown className="mr-2 h-4 w-4" />
                                        Download PDF
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onSelect={(e) => e.preventDefault()} onClick={() => handleDownload('csv', session)}>
                                        <FileDown className="mr-2 h-4 w-4" />
                                        Download CSV
                                    </DropdownMenuItem>
                                    <AlertDialogTrigger asChild>
                                        <DropdownMenuItem className="text-destructive focus:bg-destructive/10 focus:text-destructive">
                                            <Trash2 className="mr-2 h-4 w-4" />
                                            Delete
                                        </DropdownMenuItem>
                                    </AlertDialogTrigger>
                                </DropdownMenuContent>
                            </DropdownMenu>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    This action cannot be undone. This will permanently delete the session "{session.name}".
                                </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleDeleteSession(session.id!)} className="bg-destructive hover:bg-destructive/90">Delete</AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    </TableCell>
                </TableRow>
                ))
            ) : (
                <TableRow>
                <TableCell colSpan={4} className="h-24 text-center">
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
