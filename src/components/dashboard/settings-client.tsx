
"use client";

import { useTheme } from "next-themes";
import { useForm, FormProvider } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import * as XLSX from "xlsx";
import { useFirestoreCollection } from "@/hooks/use-firestore-collection";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SettingsForm } from "@/components/dashboard/settings-form";
import { Button } from "@/components/ui/button";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useToast } from "@/hooks/use-toast";
import { Loader2, FileDown } from "lucide-react";
import { auth } from "@/lib/firebase";
import { updatePassword, EmailAuthProvider, reauthenticateWithCredential } from "firebase/auth";
import { useState } from "react";
import { Member, Group, Report } from "@/lib/types";
import { Label } from "@/components/ui/label";

const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required."),
  newPassword: z.string().min(6, "New password must be at least 6 characters."),
});

const appearanceSchema = z.object({
  theme: z.enum(["light", "dark"]),
});

export function SettingsClient() {
  const { setTheme, theme } = useTheme();
  const { toast } = useToast();
  const [isPasswordLoading, setIsPasswordLoading] = useState(false);
  const { data: members, loading: membersLoading } = useFirestoreCollection<Member>("members");
  const { data: groups, loading: groupsLoading } = useFirestoreCollection<Group>("groups");
  const { data: reports, loading: reportsLoading } = useFirestoreCollection<Report>("reports");

  const passwordForm = useForm<z.infer<typeof passwordSchema>>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
    },
  });

  const appearanceForm = useForm<z.infer<typeof appearanceSchema>>({
      defaultValues: {
          theme: theme === "dark" ? "dark" : "light",
      }
  });


  async function onPasswordSubmit(values: z.infer<typeof passwordSchema>) {
    setIsPasswordLoading(true);
    const user = auth.currentUser;
    if (!user || !user.email) {
        toast({ variant: "destructive", title: "Not Authenticated" });
        setIsPasswordLoading(false);
        return;
    }

    const credential = EmailAuthProvider.credential(user.email, values.currentPassword);
    
    try {
        await reauthenticateWithCredential(user, credential);
        await updatePassword(user, values.newPassword);
        toast({ title: "Password Updated", description: "Your password has been changed successfully." });
        passwordForm.reset();
    } catch (error: any) {
        let message = "An unknown error occurred.";
        if (error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
            message = "The current password you entered is incorrect.";
        }
        toast({ variant: "destructive", title: "Update Failed", description: message });
        console.error("Password Update Error: ", error);
    } finally {
        setIsPasswordLoading(false);
    }
  }

  const handleExport = (dataType: 'members' | 'groups' | 'reports') => {
      let data: any[] = [];
      let filename = `${dataType}.xlsx`;

      if (dataType === 'members') {
          data = members.map(m => ({
              firstName: m.firstName,
              lastName: m.lastName,
              phone: m.phone,
              gender: m.gender,
              dob: m.dob.toDate().toLocaleDateString(),
              location: m.location,
          }));
      } else if (dataType === 'groups') {
           data = groups.map(g => ({
              name: g.name,
              memberCount: g.memberIds.length,
              members: g.memberIds.map(id => {
                  const member = members.find(m => m.id === id);
                  return member ? `${member.firstName} ${member.lastName}` : '';
              }).join(', ')
           }))
      } else if (dataType === 'reports') {
          data = reports.map(r => ({
              date: r.date.toDate().toLocaleString(),
              type: r.type,
              recipients: r.recipientsCount,
              message: r.message,
              status: r.status,
          }));
      }
      
      const worksheet = XLSX.utils.json_to_sheet(data);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, dataType.charAt(0).toUpperCase() + dataType.slice(1));
      XLSX.writeFile(workbook, filename);
      toast({ title: "Export Started", description: `Your ${dataType} data is being downloaded.` });
  };


  return (
    <Tabs defaultValue="profile" className="w-full">
      <TabsList className="grid w-full grid-cols-2 md:grid-cols-4 h-auto">
        <TabsTrigger value="profile">My Profile</TabsTrigger>
        <TabsTrigger value="api">API & Letterhead</TabsTrigger>
        <TabsTrigger value="data">Data Management</TabsTrigger>
        <TabsTrigger value="appearance">Appearance</TabsTrigger>
      </TabsList>
      <TabsContent value="profile">
        <Card>
          <CardHeader>
            <CardTitle>My Profile</CardTitle>
            <CardDescription>
              Manage your administrator account details.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
             <FormProvider {...passwordForm}>
                <div className="space-y-2">
                    <Label>Email</Label>
                    <Input value={auth.currentUser?.email ?? 'No email found'} readOnly disabled />
                    <p className="text-sm text-muted-foreground">You cannot change your email address at this time.</p>
                </div>
                <form id="password-form" onSubmit={passwordForm.handleSubmit(onPasswordSubmit)} className="space-y-4 pt-6">
                    <FormField
                        control={passwordForm.control}
                        name="currentPassword"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Current Password</FormLabel>
                                <FormControl>
                                    <PasswordInput {...field} placeholder="Enter your current password" />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                     <FormField
                        control={passwordForm.control}
                        name="newPassword"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>New Password</FormLabel>
                                <FormControl>
                                    <PasswordInput {...field} placeholder="Enter your new password" />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <Button type="submit" disabled={isPasswordLoading}>
                        {isPasswordLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Change Password
                    </Button>
                </form>
            </FormProvider>
          </CardContent>
        </Card>
      </TabsContent>
      <TabsContent value="api">
        <SettingsForm />
      </TabsContent>
      <TabsContent value="data">
        <Card>
            <CardHeader>
                <CardTitle>Data Management</CardTitle>
                <CardDescription>
                Export your application data to an Excel file.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="flex flex-col sm:flex-row gap-4">
                    <Button variant="outline" onClick={() => handleExport('members')} disabled={membersLoading}>
                       <FileDown className="mr-2" /> Export Members
                    </Button>
                     <Button variant="outline" onClick={() => handleExport('groups')} disabled={groupsLoading}>
                       <FileDown className="mr-2" /> Export Groups
                    </Button>
                     <Button variant="outline" onClick={() => handleExport('reports')} disabled={reportsLoading}>
                       <FileDown className="mr-2" /> Export Reports
                    </Button>
                </div>
            </CardContent>
        </Card>
      </TabsContent>
      <TabsContent value="appearance">
        <Card>
            <CardHeader>
                <CardTitle>Appearance</CardTitle>
                <CardDescription>
                Customize the look and feel of your application.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <FormProvider {...appearanceForm}>
                    <form id="appearance-form" className="space-y-4">
                        <FormField
                            control={appearanceForm.control}
                            name="theme"
                            render={({ field }) => (
                                <FormItem className="space-y-3">
                                    <FormLabel>Theme</FormLabel>
                                    <FormDescription>Select the theme for the dashboard.</FormDescription>
                                    <FormControl>
                                        <RadioGroup
                                        onValueChange={(value) => {
                                            field.onChange(value);
                                            setTheme(value);
                                        }}
                                        value={field.value}
                                        className="grid max-w-md grid-cols-2 gap-8 pt-2"
                                        >
                                        <FormItem>
                                            <FormLabel className="[&:has([data-state=checked])>div]:border-primary">
                                            <FormControl>
                                                <RadioGroupItem value="light" className="sr-only" />
                                            </FormControl>
                                            <div className="items-center rounded-md border-2 border-muted p-1 hover:border-accent">
                                                <div className="space-y-2 rounded-sm bg-[#ecedef] p-2">
                                                <div className="space-y-2 rounded-md bg-white p-2 shadow-sm">
                                                    <div className="h-2 w-[80px] rounded-lg bg-[#ecedef]" />
                                                    <div className="h-2 w-[100px] rounded-lg bg-[#ecedef]" />
                                                </div>

                                                <div className="flex items-center space-x-2 rounded-md bg-white p-2 shadow-sm">
                                                    <div className="h-4 w-4 rounded-full bg-[#ecedef]" />
                                                    <div className="h-2 w-[100px] rounded-lg bg-[#ecedef]" />
                                                </div>
                                                <div className="flex items-center space-x-2 rounded-md bg-white p-2 shadow-sm">
                                                    <div className="h-4 w-4 rounded-full bg-[#ecedef]" />
                                                    <div className="h-2 w-[100px] rounded-lg bg-[#ecedef]" />
                                                </div>
                                                </div>
                                            </div>
                                            <span className="block w-full p-2 text-center font-normal">
                                                Light
                                            </span>
                                            </FormLabel>
                                        </FormItem>
                                        <FormItem>
                                            <FormLabel className="[&:has([data-state=checked])>div]:border-primary">
                                            <FormControl>
                                                <RadioGroupItem value="dark" className="sr-only" />
                                            </FormControl>
                                            <div className="items-center rounded-md border-2 border-muted bg-popover p-1 hover:bg-accent hover:text-accent-foreground">
                                                <div className="space-y-2 rounded-sm bg-slate-950 p-2">
                                                <div className="space-y-2 rounded-md bg-slate-800 p-2 shadow-sm">
                                                    <div className="h-2 w-[80px] rounded-lg bg-slate-400" />
                                                    <div className="h-2 w-[100px] rounded-lg bg-slate-400" />
                                                </div>
                                                <div className="flex items-center space-x-2 rounded-md bg-slate-800 p-2 shadow-sm">
                                                    <div className="h-4 w-4 rounded-full bg-slate-400" />
                                                    <div className="h-2 w-[100px] rounded-lg bg-slate-400" />
                                                </div>
                                                <div className="flex items-center space-x-2 rounded-md bg-slate-800 p-2 shadow-sm">
                                                    <div className="h-4 w-4 rounded-full bg-slate-400" />
                                                    <div className="h-2 w-[100px] rounded-lg bg-slate-400" />
                                                </div>
                                                </div>
                                            </div>
                                            <span className="block w-full p-2 text-center font-normal">
                                                Dark
                                            </span>
                                            </FormLabel>
                                        </FormItem>
                                        </RadioGroup>
                                    </FormControl>
                                </FormItem>
                            )}
                        />
                    </form>
                </FormProvider>
            </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}

    
    