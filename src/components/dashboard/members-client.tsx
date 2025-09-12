
"use client";

import { useState, useEffect, useMemo } from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { useFirestoreCollection } from "@/hooks/use-firestore-collection";
import type { Member, Group } from "@/lib/types";
import { useForm, FormProvider } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Plus, Trash2, Edit, FileDown, Search } from "lucide-react";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { RadioGroup, RadioGroupItem } from "../ui/radio-group";

const memberSchema = z.object({
  firstName: z.string().min(2, "First name must be at least 2 characters."),
  lastName: z.string().min(2, "Last name must be at least 2 characters."),
  phone: z.string().regex(/^\+?[1-9]\d{1,14}$/, "Please enter a valid phone number."),
  gender: z.enum(["Male", "Female"], { required_error: "Gender is required." }),
  dob_day: z.string().min(1),
  dob_month: z.string().min(1),
  dob_year: z.string().min(1),
  location: z.string().min(2, "Location is required."),
  groupId: z.string().optional(),
});

const years = Array.from({ length: 100 }, (_, i) => new Date().getFullYear() - i);
const months = Array.from({ length: 12 }, (_, i) => i + 1);
const days = Array.from({ length: 31 }, (_, i) => i + 1);

const ROWS_PER_PAGE = 10;

export function MembersClient() {
  const { toast } = useToast();
  const { data: members, addData: addMember, deleteData: deleteMember, updateData: updateMember, loading: membersLoading } = useFirestoreCollection<Member>("members");
  const { data: groups, updateData: updateGroup, loading: groupsLoading } = useFirestoreCollection<Group>("groups");
  
  const [isMemberDialogOpen, setIsMemberDialogOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortOption, setSortOption] = useState("name-asc");
  const [locationFilter, setLocationFilter] = useState("all");
  const [groupFilter, setGroupFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);

  const form = useForm<z.infer<typeof memberSchema>>({
    resolver: zodResolver(memberSchema),
    defaultValues: { 
      firstName: "", 
      lastName: "", 
      phone: "",
      location: "",
      groupId: "none",
    },
  });

  const uniqueLocations = useMemo(() => ["all", ...Array.from(new Set(members.map(m => m.location)))], [members]);
  
  const filteredMembers = useMemo(() => {
    const isUnassignedFiltered = groupFilter === "unassigned";

    return members
      .filter(member => {
        const searchTermLower = searchTerm.toLowerCase();
        const searchMatch = searchTermLower === "" ||
          member.firstName.toLowerCase().includes(searchTermLower) ||
          member.lastName.toLowerCase().includes(searchTermLower) ||
          member.phone.includes(searchTerm) ||
          member.location.toLowerCase().includes(searchTermLower);
        
        const locationMatch = locationFilter === "all" || member.location === locationFilter;
        
        const memberGroupIds = groups.filter(g => g.memberIds.includes(member.id!)).map(g => g.id);
        const groupMatch = groupFilter === "all" || (memberGroupIds.length > 0 && memberGroupIds.includes(groupFilter));

        const unassignedMatch = isUnassignedFiltered && memberGroupIds.length === 0;

        return searchMatch && locationMatch && (groupMatch || unassignedMatch || (groupFilter === "all" && !isUnassignedFiltered));
      })
      .sort((a, b) => {
        switch (sortOption) {
          case "name-asc":
            return a.firstName.localeCompare(b.firstName);
          case "name-desc":
            return b.firstName.localeCompare(a.firstName);
          case "dob-asc":
            return a.dob.toMillis() - b.dob.toMillis();
          case "dob-desc":
            return b.dob.toMillis() - a.dob.toMillis();
          default:
            return 0;
        }
      });
  }, [members, groups, searchTerm, sortOption, locationFilter, groupFilter]);

  const totalPages = Math.ceil(filteredMembers.length / ROWS_PER_PAGE);
  const paginatedMembers = useMemo(() => {
    const startIndex = (currentPage - 1) * ROWS_PER_PAGE;
    return filteredMembers.slice(startIndex, startIndex + ROWS_PER_PAGE);
  }, [filteredMembers, currentPage]);
  
  const startIndex = (currentPage - 1) * ROWS_PER_PAGE;

  const maleCount = filteredMembers.filter(m => m.gender === 'Male').length;
  const femaleCount = filteredMembers.filter(m => m.gender === 'Female').length;

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, sortOption, locationFilter, groupFilter]);

  useEffect(() => {
    if (editingMember) {
      const dob = editingMember.dob.toDate();
      const currentGroup = groups.find(g => g.memberIds.includes(editingMember.id!));
      form.reset({
        firstName: editingMember.firstName,
        lastName: editingMember.lastName,
        phone: editingMember.phone,
        gender: editingMember.gender,
        location: editingMember.location,
        dob_day: String(dob.getDate()),
        dob_month: String(dob.getMonth() + 1),
        dob_year: String(dob.getFullYear()),
        groupId: currentGroup?.id || "none",
      });
    } else {
      form.reset({ firstName: "", lastName: "", phone: "", gender: undefined, location: "", groupId: "none", dob_day: undefined, dob_month: undefined, dob_year: undefined });
    }
  }, [editingMember, form, groups]);

  const handleDownload = (format: "pdf" | "csv") => {
    const dataToExport = filteredMembers.map(m => ({
      Name: `${m.firstName} ${m.lastName}`,
      Phone: m.phone,
      Gender: m.gender,
      "Date of Birth": format(m.dob.toDate(), "dd MMMM, yyyy"),
      Location: m.location,
      Group: groups.find(g => g.memberIds.includes(m.id!))?.name || "N/A"
    }));

    if (format === "pdf") {
      const doc = new jsPDF();
      autoTable(doc, {
        head: [['Name', 'Phone', 'Gender', 'Date of Birth', 'Location', 'Group']],
        body: dataToExport.map(Object.values),
      });
      doc.save("members.pdf");
    } else {
      const worksheet = XLSX.utils.json_to_sheet(dataToExport);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Members");
      XLSX.writeFile(workbook, "members.csv");
    }
    toast({ title: "Download Started", description: `Your ${format.toUpperCase()} file is being generated.` });
  };


  function handleOpenNewMemberDialog() {
    setEditingMember(null);
    form.reset({ firstName: "", lastName: "", phone: "", gender: undefined, location: "", groupId: "none", dob_day: undefined, dob_month: undefined, dob_year: undefined });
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
      gender: values.gender,
      dob: dob,
      location: values.location,
    };
    
    const newGroupId = values.groupId === "none" ? undefined : values.groupId;

    if (editingMember) {
      await updateMember(editingMember.id!, memberData);
      
      const oldGroup = groups.find(g => g.memberIds.includes(editingMember.id!));

      if (oldGroup && oldGroup.id !== newGroupId) {
          const updatedOldGroupIds = oldGroup.memberIds.filter(id => id !== editingMember.id!);
          await updateGroup(oldGroup.id!, { memberIds: updatedOldGroupIds });
      }
      
      if (newGroupId && newGroupId !== oldGroup?.id) {
          const newGroup = groups.find(g => g.id === newGroupId);
          if (newGroup) {
              const updatedNewGroupIds = [...newGroup.memberIds, editingMember.id!];
              await updateGroup(newGroup.id!, { memberIds: updatedNewGroupIds });
          }
      }
      toast({ title: "Member Updated", description: `${values.firstName} ${values.lastName} has been updated.` });
    } else {
      const newMemberDoc = await addMember(memberData as any);
      if (newGroupId && newMemberDoc) {
          const groupToUpdate = groups.find(g => g.id === newGroupId);
          if (groupToUpdate) {
              const updatedMemberIds = [...groupToUpdate.memberIds, newMemberDoc.id];
              await updateGroup(newGroupId, { memberIds: updatedMemberIds });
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
          Here is a list of all your contacts. You can search, filter, and download your data.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col gap-4">
          <div className="relative w-full md:max-w-lg">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                  placeholder="Search by name, phone, location..."
                  className="pl-9 w-full"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
              />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-row sm:items-center">
              <Select value={sortOption} onValueChange={setSortOption}>
                  <SelectTrigger className="w-full sm:w-[150px]">
                      <SelectValue placeholder="Sort by..." />
                  </SelectTrigger>
                  <SelectContent>
                      <SelectItem value="name-asc">Name (A-Z)</SelectItem>
                      <SelectItem value="name-desc">Name (Z-A)</SelectItem>
                      <SelectItem value="dob-asc">Birthday (Asc)</SelectItem>
                      <SelectItem value="dob-desc">Birthday (Desc)</SelectItem>
                  </SelectContent>
              </Select>
              <Select value={locationFilter} onValueChange={setLocationFilter}>
                  <SelectTrigger className="w-full sm:w-[150px]">
                      <SelectValue placeholder="Filter by Location" />
                  </SelectTrigger>
                  <SelectContent>
                      {uniqueLocations.map(loc => (
                        <SelectItem key={loc} value={loc}>{loc === 'all' ? 'All Locations' : loc}</SelectItem> 
                      ))}
                  </SelectContent>
              </Select>
              <Select value={groupFilter} onValueChange={setGroupFilter}>
                  <SelectTrigger className="w-full sm:w-[150px]">
                      <SelectValue placeholder="Filter by Group" />
                  </SelectTrigger>
                  <SelectContent>
                      <SelectItem value="all">All Groups</SelectItem>
                       <SelectItem value="unassigned">Unassigned</SelectItem>
                      {groups.map(g => (
                        <SelectItem key={g.id} value={g.id!}>{g.name}</SelectItem> 
                      ))}
                  </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="w-full sm:w-auto">
                    <FileDown className="mr-2 h-4 w-4" />
                    Download
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem onClick={() => handleDownload("pdf")}>Download as PDF</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleDownload("csv")}>Download as CSV</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <Dialog open={isMemberDialogOpen} onOpenChange={setIsMemberDialogOpen}>
                <DialogTrigger asChild>
                  <Button onClick={handleOpenNewMemberDialog} className="w-full sm:w-auto">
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
                    <form onSubmit={form.handleSubmit(handleMemberSubmit)} className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4">
                      <FormField control={form.control} name="firstName" render={({ field }) => ( <FormItem><FormLabel>First Name</FormLabel><FormControl><Input placeholder="John" {...field} /></FormControl><FormMessage /></FormItem> )} />
                      <FormField control={form.control} name="lastName" render={({ field }) => ( <FormItem><FormLabel>Last Name</FormLabel><FormControl><Input placeholder="Doe" {...field} /></FormControl><FormMessage /></FormItem> )} />
                      <FormField control={form.control} name="phone" render={({ field }) => ( <FormItem className="md:col-span-2"><FormLabel>Phone Number</FormLabel><FormControl><Input placeholder="+233244000000" {...field} /></FormControl><FormMessage /></FormItem> )} />
                      <FormField
                          control={form.control}
                          name="gender"
                          render={({ field }) => (
                            <FormItem className="space-y-3 md:col-span-2">
                              <FormLabel>Gender</FormLabel>
                              <FormControl>
                                <RadioGroup
                                  onValueChange={field.onChange}
                                  defaultValue={field.value}
                                  className="flex space-x-4"
                                >
                                  <FormItem className="flex items-center space-x-2 space-y-0">
                                    <FormControl>
                                      <RadioGroupItem value="Male" />
                                    </FormControl>
                                    <FormLabel className="font-normal">
                                      Male
                                    </FormLabel>
                                  </FormItem>
                                  <FormItem className="flex items-center space-x-2 space-y-0">
                                    <FormControl>
                                      <RadioGroupItem value="Female" />
                                    </FormControl>
                                    <FormLabel className="font-normal">
                                      Female
                                    </FormLabel>
                                  </FormItem>
                                </RadioGroup>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      <div className="md:col-span-2">
                        <FormLabel>Date of Birth</FormLabel>
                        <div className="grid grid-cols-3 gap-2 mt-2">
                            <FormField control={form.control} name="dob_day" render={({ field }) => ( <FormItem><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Day" /></SelectTrigger></FormControl><SelectContent>{days.map(d => <SelectItem key={d} value={String(d)}>{d}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem> )} />
                            <FormField control={form.control} name="dob_month" render={({ field }) => ( <FormItem><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Month" /></SelectTrigger></FormControl><SelectContent>{months.map(m => <SelectItem key={m} value={String(m)}>{format(new Date(2000, m - 1), 'MMMM')}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem> )} />
                            <FormField control={form.control} name="dob_year" render={({ field }) => ( <FormItem><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Year" /></SelectTrigger></FormControl><SelectContent>{years.map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem> )} />
                        </div>
                      </div>
                      <FormField control={form.control} name="location" render={({ field }) => ( <FormItem><FormLabel>Location</FormLabel><FormControl><Input placeholder="e.g., Accra" {...field} /></FormControl><FormMessage /></FormItem> )} />
                      <FormField control={form.control} name="groupId" render={({ field }) => ( <FormItem><FormLabel>Assign to Group</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Select a group" /></SelectTrigger></FormControl><SelectContent><SelectItem value="none">Unassigned</SelectItem>{groups.map(g => <SelectItem key={g.id} value={g.id!}>{g.name}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem> )} />
                      <DialogFooter className="md:col-span-2 pt-4">
                        <Button type="submit">{editingMember ? 'Save Changes' : 'Add Member'}</Button>
                      </DialogFooter>
                    </form>
                  </FormProvider>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </div>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[50px]">#</TableHead>
                <TableHead>Name</TableHead>
                <TableHead className="hidden sm:table-cell">Phone</TableHead>
                <TableHead className="hidden lg:table-cell">Birthday</TableHead>
                <TableHead className="hidden md:table-cell">Gender</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedMembers.length > 0 ? (
                paginatedMembers.map((member, index) => (
                  <TableRow key={member.id}>
                    <TableCell>{startIndex + index + 1}</TableCell>
                    <TableCell className="font-medium">
                      <div>{member.firstName} {member.lastName}</div>
                      <div className="text-muted-foreground sm:hidden">{member.phone}</div>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">{member.phone}</TableCell>
                    <TableCell className="hidden lg:table-cell">{format(member.dob.toDate(), "dd MMMM")}</TableCell>
                    <TableCell className="hidden md:table-cell">{member.gender}</TableCell>
                    <TableCell className="text-right">
                       <Button variant="ghost" size="icon" onClick={() => handleOpenEditMemberDialog(member)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" onClick={() => handleDeleteMember(member.id!)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center">
                    No members found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
        
         <CardFooter className="flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-sm text-muted-foreground">
                Showing <strong>{Math.min(startIndex + 1, filteredMembers.length)}-{Math.min(startIndex + ROWS_PER_PAGE, filteredMembers.length)}</strong> of <strong>{filteredMembers.length}</strong> members. 
                (Males: {maleCount}, Females: {femaleCount})
            </div>
            {totalPages > 1 && (
                <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => setCurrentPage(1)} disabled={currentPage === 1}>{"<<"}</Button>
                    <Button variant="outline" size="sm" onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))} disabled={currentPage === 1}>Previous</Button>
                     <span className="text-sm text-muted-foreground">Page {currentPage} of {totalPages}</span>
                    <Button variant="outline" size="sm" onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))} disabled={currentPage === totalPages}>Next</Button>
                    <Button variant="outline" size="sm" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages}>{">>"}</Button>
                </div>
            )}
        </CardFooter>
      </CardContent>
    </Card>
  );
}

    