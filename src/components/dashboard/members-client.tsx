"use client";

import { useState } from "react";
import { useLocalStorage } from "@/hooks/use-local-storage";
import type { Member, Group } from "@/lib/types";
import { useForm, FormProvider } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Plus, Trash2 } from "lucide-react";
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
  const [members, setMembers] = useLocalStorage<Member[]>("sms-members", []);
  const [groups, setGroups] = useLocalStorage<Group[]>("sms-groups", []);
  const [isNewMemberDialogOpen, setIsNewMemberDialogOpen] = useState(false);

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

  function handleCreateMember(values: z.infer<typeof memberSchema>) {
    const dob = `${values.dob_year}-${String(values.dob_month).padStart(2, '0')}-${String(values.dob_day).padStart(2, '0')}`;
    const newMember: Member = {
      id: new Date().toISOString(),
      firstName: values.firstName,
      lastName: values.lastName,
      phone: values.phone,
      dob: dob,
      location: values.location,
    };
    
    const updatedMembers = [...members, newMember];
    setMembers(updatedMembers);

    if (values.groupId) {
        const updatedGroups = groups.map(g => {
            if (g.id === values.groupId) {
                return { ...g, memberIds: [...g.memberIds, newMember.id]};
            }
            return g;
        });
        setGroups(updatedGroups);
    }

    toast({ title: "Member Added", description: `${values.firstName} ${values.lastName} has been added.` });
    form.reset();
    setIsNewMemberDialogOpen(false);
  }

  function handleDeleteMember(memberId: string) {
    // Remove member from any groups they are in
    const updatedGroups = groups.map(g => ({
        ...g,
        memberIds: g.memberIds.filter(id => id !== memberId)
    }));
    setGroups(updatedGroups);
    
    setMembers(members.filter((m) => m.id !== memberId));
    toast({ title: "Member Deleted", description: "The contact has been deleted." });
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
          <Dialog open={isNewMemberDialogOpen} onOpenChange={setIsNewMemberDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2" />
                New Member
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px]">
              <DialogHeader>
                <DialogTitle>Add New Member</DialogTitle>
                <DialogDescription>
                  Enter the details of the new contact.
                </DialogDescription>
              </DialogHeader>
              <FormProvider {...form}>
                <form onSubmit={form.handleSubmit(handleCreateMember)} className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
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
                                 <Select onValueChange={field.onChange} defaultValue={field.value}>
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
                                 <Select onValueChange={field.onChange} defaultValue={field.value}>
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
                        <FormLabel>Assign to Group</FormLabel>
                         <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                                <SelectTrigger><SelectValue placeholder="Select a group (optional)" /></SelectTrigger>
                            </FormControl>
                            <SelectContent>
                                {groups.map(g => <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>)}
                            </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <DialogFooter className="md:col-span-2">
                    <Button type="submit">Add Member</Button>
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
                <TableHead>Date of Birth</TableHead>
                <TableHead>Location</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.length > 0 ? (
                members.map((member) => (
                  <TableRow key={member.id}>
                    <TableCell className="font-medium">{member.firstName} {member.lastName}</TableCell>
                    <TableCell>{member.phone}</TableCell>
                    <TableCell>{format(new Date(member.dob), "dd MMMM, yyyy")}</TableCell>
                    <TableCell>{member.location}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:text-destructive"
                        onClick={() => handleDeleteMember(member.id)}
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
