
"use client";

import { useState, useEffect } from "react";
import { useFirestoreCollection } from "@/hooks/use-firestore-collection";
import type { Group, Member } from "@/lib/types";
import { Plus, Trash2, UserPlus, X, Edit } from "lucide-react";
import { useForm, FormProvider } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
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
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

const groupSchema = z.object({
  name: z.string().min(2, "Group name must be at least 2 characters."),
  color: z.string().min(1, "Please select a color."),
});

const assignMemberSchema = z.object({
  memberId: z.string().min(1, "Please select a member."),
});

const colors = [
  { name: 'Red', value: 'bg-red-500' },
  { name: 'Blue', value: 'bg-blue-500' },
  { name: 'Green', value: 'bg-green-500' },
  { name: 'Yellow', value: 'bg-yellow-500' },
  { name: 'Purple', value: 'bg-purple-500' },
  { name: 'Indigo', value: 'bg-indigo-500' },
  { name: 'Pink', value: 'bg-pink-500' },
  { name: 'Gray', value: 'bg-gray-500' },
];

export function GroupsClient() {
  const { toast } = useToast();
  const { data: groups, addData: addGroup, deleteData: deleteGroup, updateData: updateGroup, loading: groupsLoading } = useFirestoreCollection<Group>("groups");
  const { data: members, loading: membersLoading } = useFirestoreCollection<Member>("members");
  const [isGroupDialogOpen, setIsGroupDialogOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<Group | null>(null);

  const form = useForm<z.infer<typeof groupSchema>>({
    resolver: zodResolver(groupSchema),
    defaultValues: { name: "", color: "" },
  });

  const assignMemberForm = useForm({
    resolver: zodResolver(assignMemberSchema),
    defaultValues: { memberId: "" },
  });

  useEffect(() => {
    if (editingGroup) {
      form.reset({
        name: editingGroup.name,
        color: editingGroup.color,
      });
    } else {
      form.reset({ name: "", color: "" });
    }
  }, [editingGroup, form]);

  function handleOpenNewGroupDialog() {
    setEditingGroup(null);
    form.reset({ name: "", color: "" });
    setIsGroupDialogOpen(true);
  }

  function handleOpenEditGroupDialog(group: Group) {
    setEditingGroup(group);
    setIsGroupDialogOpen(true);
  }

  async function handleGroupSubmit(values: z.infer<typeof groupSchema>) {
    if (editingGroup) {
      await updateGroup(editingGroup.id!, { name: values.name, color: values.color });
      toast({ title: "Group Updated", description: `Group "${values.name}" has been updated.` });
    } else {
      const newGroup: Omit<Group, 'id' | 'createdAt'> = {
        name: values.name,
        color: values.color,
        memberIds: [],
      };
      await addGroup(newGroup as any);
      toast({ title: "Group Created", description: `Group "${values.name}" has been created.` });
    }
    form.reset();
    setEditingGroup(null);
    setIsGroupDialogOpen(false);
  }

  async function handleDeleteGroup(groupId: string) {
    if (!groupId) return;
    await deleteGroup(groupId);
    toast({ title: "Group Deleted", description: "The group has been deleted." });
  }

  async function handleAssignMember(groupId: string, values: z.infer<typeof assignMemberSchema>) {
    const group = groups.find(g => g.id === groupId);
    if (group && !group.memberIds.includes(values.memberId)) {
        const updatedMemberIds = [...group.memberIds, values.memberId];
        await updateGroup(groupId, { memberIds: updatedMemberIds });
        toast({ title: "Member Assigned", description: "The member has been added to the group." });
    }
    assignMemberForm.reset();
  }
  
  async function handleRemoveMember(groupId: string, memberId: string) {
    const group = groups.find(g => g.id === groupId);
    if (group) {
        const updatedMemberIds = group.memberIds.filter(id => id !== memberId);
        await updateGroup(groupId, { memberIds: updatedMemberIds });
        toast({ title: "Member Removed", description: "The member has been removed from the group." });
    }
  }

  const getMemberById = (id: string) => members.find((m) => m.id === id);

  if (groupsLoading || membersLoading) {
      return <div>Loading...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Dialog open={isGroupDialogOpen} onOpenChange={setIsGroupDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={handleOpenNewGroupDialog}>
              <Plus className="mr-2" />
              New Group
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingGroup ? 'Edit Group' : 'Create New Group'}</DialogTitle>
              <DialogDescription>
                {editingGroup ? 'Update the details for your group.' : 'Enter a name for your new contact group.'}
              </DialogDescription>
            </DialogHeader>
            <FormProvider {...form}>
              <form onSubmit={form.handleSubmit(handleGroupSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Group Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., Youth Fellowship" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                 <FormField
                  control={form.control}
                  name="color"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Group Color</FormLabel>
                       <FormControl>
                        <div className="flex flex-wrap gap-2">
                          {colors.map(color => (
                            <button
                              type="button"
                              key={color.value}
                              className={cn("h-8 w-8 rounded-full border-2", color.value, field.value === color.value ? 'border-primary' : 'border-transparent')}
                              onClick={() => field.onChange(color.value)}
                              aria-label={color.name}
                            />
                          ))}
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <Button type="submit">{editingGroup ? 'Save Changes' : 'Create Group'}</Button>
                </DialogFooter>
              </form>
            </FormProvider>
          </DialogContent>
        </Dialog>
      </div>

      {groups.length === 0 ? (
        <Card className="text-center py-12">
          <CardContent>
            <h3 className="text-lg font-medium">No Groups Found</h3>
            <p className="text-sm text-muted-foreground">
              Create your first group to start organizing your contacts.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {groups.map((group) => (
            <Card key={group.id} className="flex flex-col">
              <CardHeader className={cn("flex-row items-start justify-between", group.color)}>
                <div className="text-white">
                  <CardTitle>{group.name}</CardTitle>
                  <CardDescription className="text-white/80">{group.memberIds.length} members</CardDescription>
                </div>
                <div className="flex items-center">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-white/80 hover:text-white shrink-0"
                    onClick={() => handleOpenEditGroupDialog(group)}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-white/80 hover:text-white shrink-0"
                    onClick={() => handleDeleteGroup(group.id!)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                 </div>
              </CardHeader>
              <CardContent className="flex-grow space-y-2 pt-6">
                 {group.memberIds.map((memberId) => {
                    const member = getMemberById(memberId);
                    return member ? (
                      <div key={memberId} className="flex items-center justify-between text-sm">
                        <span>{member.firstName} {member.lastName}</span>
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleRemoveMember(group.id!, memberId)}>
                            <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : null;
                  })}
              </CardContent>
              <CardFooter>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm" className="w-full">
                      <UserPlus className="mr-2 h-4 w-4" />
                      Assign Member
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Assign Member to {group.name}</DialogTitle>
                    </DialogHeader>
                    <FormProvider {...assignMemberForm}>
                      <form
                        onSubmit={assignMemberForm.handleSubmit((values) => handleAssignMember(group.id!, values))}
                        className="space-y-4"
                      >
                        <FormField
                          control={assignMemberForm.control}
                          name="memberId"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Member</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select a member to add" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {members
                                    .filter(m => !group.memberIds.includes(m.id!))
                                    .map((member) => (
                                      <SelectItem key={member.id} value={member.id!}>
                                        {member.firstName} {member.lastName} ({member.phone})
                                      </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <DialogFooter>
                          <Button type="submit">Assign Member</Button>
                        </DialogFooter>
                      </form>
                    </FormProvider>
                  </DialogContent>
                </Dialog>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
