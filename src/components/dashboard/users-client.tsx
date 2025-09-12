
"use client";

import { useState, useEffect } from "react";
import { useForm, FormProvider } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { format } from "date-fns";
import { Plus, Edit, Trash2, MoreHorizontal, User, ShieldCheck, Eye, ShieldOff } from "lucide-react";
import type { AppUser } from "@/lib/types";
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
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "../ui/password-input";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "../ui/skeleton";
import { Badge } from "../ui/badge";
import { listUsersFlow, createUserFlow, updateUserFlow, deleteUserFlow } from "@/ai/flows/manage-users-flow";

const userSchema = z.object({
  email: z.string().email("Please enter a valid email."),
  password: z.string().min(6, "Password must be at least 6 characters."),
  role: z.enum(["Admin", "Editor", "Viewer"]),
});

const editUserSchema = z.object({
    role: z.enum(["Admin", "Editor", "Viewer"]),
});

const roleIcons = {
    Admin: <ShieldCheck className="h-4 w-4 text-destructive" />,
    Editor: <Edit className="h-4 w-4 text-primary" />,
    Viewer: <Eye className="h-4 w-4 text-muted-foreground" />,
};

export function UsersClient() {
  const { toast } = useToast();
  const [users, setUsers] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [isUserDialogOpen, setIsUserDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AppUser | null>(null);

  const createUserForm = useForm<z.infer<typeof userSchema>>({
    resolver: zodResolver(userSchema),
    defaultValues: { email: "", password: "", role: "Viewer" },
  });

  const editUserForm = useForm<z.infer<typeof editUserSchema>>({
    resolver: zodResolver(editUserSchema),
  });

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const userList = await listUsersFlow();
      setUsers(userList);
    } catch (error: any) {
      toast({ variant: "destructive", title: "Failed to load users", description: error.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    if (editingUser) {
        editUserForm.reset({ role: editingUser.role as any });
    }
  }, [editingUser, editUserForm]);


  function handleOpenNewUserDialog() {
    setEditingUser(null);
    createUserForm.reset({ email: "", password: "", role: "Viewer" });
    setIsUserDialogOpen(true);
  }

  function handleOpenEditUserDialog(user: AppUser) {
    setEditingUser(user);
    setIsUserDialogOpen(true);
  }

  async function handleCreateUser(values: z.infer<typeof userSchema>) {
    try {
      await createUserFlow(values);
      toast({ title: "User Created", description: `An account for ${values.email} has been created.` });
      fetchUsers();
      setIsUserDialogOpen(false);
    } catch (error: any) {
      toast({ variant: "destructive", title: "Creation Failed", description: error.message });
    }
  }
  
  async function handleUpdateUser(values: z.infer<typeof editUserSchema>) {
    if (!editingUser) return;
    try {
      await updateUserFlow({ uid: editingUser.uid, role: values.role });
      toast({ title: "User Updated", description: `${editingUser.email}'s role has been changed.` });
      fetchUsers();
      setIsUserDialogOpen(false);
    } catch (error: any) {
        toast({ variant: "destructive", title: "Update Failed", description: error.message });
    }
  }
  
  async function handleDeleteUser(user: AppUser) {
      try {
          await deleteUserFlow(user.uid);
          toast({ title: "User Deleted", description: `The user ${user.email} has been deleted.`});
          fetchUsers();
      } catch (error: any) {
          toast({ variant: "destructive", title: "Deletion Failed", description: error.message });
      }
  }

  if (loading) {
    return (
        <div className="space-y-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
        </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Dialog open={isUserDialogOpen} onOpenChange={setIsUserDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={handleOpenNewUserDialog}>
              <Plus className="mr-2 h-4 w-4" /> New User
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingUser ? 'Edit User' : 'Create New User'}</DialogTitle>
              <DialogDescription>
                {editingUser ? `Update the role for ${editingUser.email}.` : 'Enter the details for the new user account.'}
              </DialogDescription>
            </DialogHeader>
            {editingUser ? (
                 <FormProvider {...editUserForm}>
                    <form id="edit-user-form" onSubmit={editUserForm.handleSubmit(handleUpdateUser)} className="space-y-4">
                        <FormField control={editUserForm.control} name="role" render={({ field }) => (
                           <FormItem>
                               <FormLabel>Role</FormLabel>
                               <Select onValueChange={field.onChange} defaultValue={field.value}>
                                   <FormControl>
                                       <SelectTrigger><SelectValue placeholder="Select a role" /></SelectTrigger>
                                   </FormControl>
                                   <SelectContent>
                                       <SelectItem value="Admin">Admin</SelectItem>
                                       <SelectItem value="Editor">Editor</SelectItem>
                                       <SelectItem value="Viewer">Viewer</SelectItem>
                                   </SelectContent>
                               </Select>
                               <FormMessage />
                           </FormItem>
                        )} />
                    </form>
                 </FormProvider>
            ) : (
                <FormProvider {...createUserForm}>
                    <form id="create-user-form" onSubmit={createUserForm.handleSubmit(handleCreateUser)} className="space-y-4">
                        <FormField control={createUserForm.control} name="email" render={({ field }) => ( <FormItem><FormLabel>Email</FormLabel><FormControl><Input placeholder="user@example.com" {...field} /></FormControl><FormMessage /></FormItem>)} />
                        <FormField control={createUserForm.control} name="password" render={({ field }) => ( <FormItem><FormLabel>Password</FormLabel><FormControl><PasswordInput placeholder="••••••••" {...field} /></FormControl><FormMessage /></FormItem>)} />
                        <FormField control={createUserForm.control} name="role" render={({ field }) => (
                           <FormItem>
                               <FormLabel>Role</FormLabel>
                               <Select onValueChange={field.onChange} defaultValue={field.value}>
                                   <FormControl>
                                       <SelectTrigger><SelectValue placeholder="Select a role" /></SelectTrigger>
                                   </FormControl>
                                   <SelectContent>
                                       <SelectItem value="Admin">Admin</SelectItem>
                                       <SelectItem value="Editor">Editor</SelectItem>
                                       <SelectItem value="Viewer">Viewer</SelectItem>
                                   </SelectContent>
                               </Select>
                               <FormMessage />
                           </FormItem>
                        )} />
                    </form>
                </FormProvider>
            )}
            <DialogFooter>
                <Button variant="outline" onClick={() => setIsUserDialogOpen(false)}>Cancel</Button>
                <Button type="submit" form={editingUser ? 'edit-user-form' : 'create-user-form'}>
                    {editingUser ? 'Save Changes' : 'Create User'}
                </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Date Created</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.length > 0 ? (
              users.map((user) => (
                <TableRow key={user.uid}>
                  <TableCell className="font-medium">{user.email}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                        {roleIcons[user.role as keyof typeof roleIcons]}
                        <span>{user.role}</span>
                    </div>
                  </TableCell>
                  <TableCell>{format(new Date(user.createdAt), "dd MMMM, yyyy")}</TableCell>
                  <TableCell>
                    <Badge variant={user.disabled ? 'secondary' : 'default'}>{user.disabled ? 'Disabled' : 'Active'}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <AlertDialog>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                          <DropdownMenuItem onClick={() => handleOpenEditUserDialog(user)}>
                            <Edit className="mr-2 h-4 w-4" /> Edit Role
                          </DropdownMenuItem>
                           <AlertDialogTrigger asChild>
                             <DropdownMenuItem className="text-destructive focus:bg-destructive/10 focus:text-destructive">
                                <Trash2 className="mr-2 h-4 w-4" /> Delete User
                              </DropdownMenuItem>
                           </AlertDialogTrigger>
                        </DropdownMenuContent>
                      </DropdownMenu>
                       <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                            <AlertDialogDescription>
                                This will permanently delete the user account for {user.email}. This action cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDeleteUser(user)} className="bg-destructive hover:bg-destructive/90">Delete</AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center">
                  No users found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
