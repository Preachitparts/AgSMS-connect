
"use client";

import { useState, useEffect } from "react";
import { useFirestoreCollection } from "@/hooks/use-firestore-collection";
import type { Member, Group } from "@/lib/types";
import { useForm, FormProvider } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Plus, Trash2, Edit } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { Timestamp } from "firebase/firestore";

const memberSchema = z.object({
  firstName: z.string().min(2, "First name must be at least 2 characters."),
  lastName: z.string().min(2, "Last name must be at least 2 characters."),
  phone: z.string().regex(/^\+?[1-9]\d{1,14}$/, "Please enter a valid phone number."),
  dob_day: z.string().min(1),
  dob_month: z.string().min(1),
  dob_year: z.string().min(1),
  location: z.string().min(2, "Location is required."),
  groupId: z.string().optional(),
});

const years = Array.from({ length: 100 }, (_, i) => new Date().getFullYear() - i);
const months = Array.from({ length: 12 }, (_, i) => i + 1);
const days = Array.from({ length: 31 }, (_, i) => i + 1);

export function MembersClient() {
  const { toast } = useToast();
  const { data: members, addData: addMember, deleteData: deleteMember, updateData: updateMember, loading: membersLoading } = useFirestoreCollection<Member>("members");
  const { data: groups, updateData: updateGroup, loading: groupsLoading } = useFirestoreCollection<Group>("groups");
  const [isMemberDialogOpen, setIsMemberDialogOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);

  const form = useForm<z.infer<typeof memberSchema>>({
    resolver: zodResolver(memberSchema),
    defaultValues: { 
      firstName: "", 
      lastName: "", 
      phone: "",
      location: "",
      groupId: "",
    },
  });

  useEffect(() => {
    if (editingMember) {
      const dob = editingMember.dob.toDate();
      const currentGroup = groups.find(g => g.memberIds.includes(editingMember.id!));
      form.reset({
        firstName: editingMember.firstName,
        lastName: editingMember.lastName,
        phone: editingMember.phone,
        location: editingMember.location,
        dob_day: String(dob.getDate()),
        dob_month: String(dob.getMonth() + 1),
        dob_year: String(dob.getFullYear()),
        groupId: currentGroup?.id || "",
      });
    } else {
      form.reset({
        firstName: "", 
        lastName: "", 
        phone: "",
        location: "",
        groupId: "",
        dob_day: undefined,
        dob_month: undefined,
        dob_year: undefined,
      });
    }
  }, [editingMember, form, groups]);

  function handleOpenNewMemberDialog() {
    setEditingMember(null);
    form.reset({
      firstName: "", 
      lastName: "", 
      phone: "",
      location: "",
      groupId: "",
      dob_day: undefined,
      dob_month: undefined,
      dob_year: undefined,
    });
    setIsMemberDialogOpen(true);
  }

  function handleOpenEditMemberDialog(member: Member) {
    setEditingMember(member);
    setIsMemberDialogOpen(true);
  }

  async function handleMemberSubmit(values: z.infer<typeof memberSchema>) {
    const dob = Timestamp.fromDate(new Date(parseInt(values.dob_year), parseInt(values.dob_month) - 1, parseInt(values.dob_day)));
    const memberData: Omit<Member, 'id' | 'createdAt'> = {
      firstName: values.firstName,
      lastName: values.lastName,
      phone: values.phone,
      dob: dob,
      location: values.location,
    };

    if (editingMember) {
      await updateMember(editingMember.id!, memberData);
      toast({ title: "Member Updated", description: `${values.firstName} ${values.lastName} has been updated.` });
    } else {
      const newMemberDoc = await addMember(memberData as any);
      if (values.groupId && newMemberDoc) {
          const groupToUpdate = groups.find(g => g.id === values.groupId);
          if (groupToUpdate) {
              const updatedMemberIds = [...groupToUpdate.memberIds, newMemberDoc.id];
              await updateGroup(values.groupId, { memberIds: updatedMemberIds });
          }
      }
      toast({ title: "Member Added", description: `${values.firstName} ${values.lastName} has been added.` });
    }
    
    setEditingMember(null);
    setIsMemberDialogOpen(false);
  }

  async function handleDeleteMember(memberId: string) {
    if (!memberId) return;
    for (const group of groups) {
      if (group.memberIds.includes(memberId)) {
        const updatedMemberIds = group.memberIds.filter(id => id !== memberId);
        await updateGroup(group.id!, { memberIds: updatedMemberIds });
      }
    }
    await deleteMember(memberId);
    toast({ title: "Member Deleted", description: "The contact has been deleted." });
  }

  if (membersLoading || groupsLoading) {
    return <div>Loading members...</div>;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>All Members</CardTitle>
        <CardDescription>
          Here is a list of all your contacts.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex justify-end mb-4">
          <Dialog open={isMemberDialogOpen} onOpenChange={setIsMemberDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={handleOpenNewMemberDialog}>
                <Plus className="mr-2" />
                New Member
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px]">
              <DialogHeader>
                <DialogTitle>{editingMember ? 'Edit Member' : 'Add New Member'}</DialogTitle>
                <DialogDescription>
                  {editingMember ? 'Update the details for this contact.' : 'Enter the details of the new contact.'}
                </DialogDescription>
              </DialogHeader>
              <FormProvider {...form}>
                <form onSubmit={form.handleSubmit(handleMemberSubmit)} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="firstName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>First Name</FormLabel>
                        <FormControl>
                          <Input placeholder="John" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                   <FormField
                    control={form.control}
                    name="lastName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Last Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Doe" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem className="md:col-span-2">
                        <FormLabel>Phone Number</FormLabel>
                        <FormControl>
                          <Input placeholder="+233244000000" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="md:col-span-2">
                    <FormLabel>Date of Birth</FormLabel>
                    <div className="grid grid-cols-3 gap-2 mt-2">
                        <FormField
                        control={form.control}
                        name="dob_day"
                        render={({ field }) => (
                            <FormItem>
                                <Select onValueChange={field.onChange} value={field.value}>
                                    <FormControl>
                                        <SelectTrigger><SelectValue placeholder="Day" /></SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                        {days.map(d => <SelectItem key={d} value={String(d)}>{d}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </FormItem>
                        )}
                        />
                        <FormField
                        control={form.control}
                        name="dob_month"
                        render={({ field }) => (
                            <FormItem>
                                 <Select onValueChange={field.onChange} value={field.value}>
                                    <FormControl>
                                        <SelectTrigger><SelectValue placeholder="Month" /></SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                        {months.map(m => <SelectItem key={m} value={String(m)}>{format(new Date(2000, m - 1), 'MMMM')}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </FormItem>
                        )}
                        />
                        <FormField
                        control={form.control}
                        name="dob_year"
                        render={({ field }) => (
                            <FormItem>
                                 <Select onValueChange={field.onChange} value={field.value}>
                                    <FormControl>
                                        <SelectTrigger><SelectValue placeholder="Year" /></SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                        {years.map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </FormItem>
                        )}
                        />
                    </div>
                  </div>
                   <FormField
                    control={form.control}
                    name="location"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Location</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., Accra" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                   <FormField
                    control={form.control}
                    name="groupId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Assign to Group (Optional)</FormLabel>
                         <Select onValueChange={field.onChange} value={field.value} disabled={!!editingMember}>
                            <FormControl>
                                <SelectTrigger><SelectValue placeholder="Select a group" /></SelectTrigger>
                            </FormControl>
                            <SelectContent>
                                {groups.map(g => <SelectItem key={g.id} value={g.id!}>{g.name}</SelectItem>)}
                            </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <DialogFooter className="md:col-span-2">
                    <Button type="submit">{editingMember ? 'Save Changes' : 'Add Member'}</Button>
                  </DialogFooter>
                </form>
              </FormProvider>
            </DialogContent>
          </Dialog>
        </div>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Phone Number</TableHead>
                <TableHead className="hidden md:table-cell">Date of Birth</TableHead>
                <TableHead className="hidden md:table-cell">Location</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.length > 0 ? (
                members.map((member) => (
                  <TableRow key={member.id}>
                    <TableCell className="font-medium">{member.firstName} {member.lastName}</TableCell>
                    <TableCell>{member.phone}</TableCell>
                    <TableCell className="hidden md:table-cell">{format(member.dob.toDate(), "dd MMMM, yyyy")}</TableCell>
                    <TableCell className="hidden md:table-cell">{member.location}</TableCell>
                    <TableCell className="text-right">
                       <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleOpenEditMemberDialog(member)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:text-destructive"
                        onClick={() => handleDeleteMember(member.id!)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center">
                    No members found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
