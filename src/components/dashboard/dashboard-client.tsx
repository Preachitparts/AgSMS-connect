
"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useFirestoreCollection } from "@/hooks/use-firestore-collection";
import type { Report, Member, Group } from "@/lib/types";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowUpRight, MessageSquare, Users, CheckCircle, FileWarning, FolderKanban } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table";
import { Badge } from "../ui/badge";
import { format } from "date-fns";

export function DashboardClient() {
  const { data: reports, loading: reportsLoading } = useFirestoreCollection<Report>("reports");
  const { data: members, loading: membersLoading } = useFirestoreCollection<Member>("members");
  const { data: groups, loading: groupsLoading } = useFirestoreCollection<Group>("groups");

  const recentReports = reports.slice(0, 5);
  
  if (reportsLoading || membersLoading || groupsLoading) {
      return <DashboardSkeleton />;
  }

  const totalMessagesSent = reports.reduce((acc, report) => acc + report.recipientsCount, 0);
  const totalContacts = members.length;
  const totalGroups = groups.length;
  const sentReports = reports.filter(r => r.status === 'Sent');
  const deliveryRate = reports.length > 0 ? (sentReports.length / reports.length) * 100 : 0;


  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Messages Sent</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalMessagesSent.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Across all campaigns.</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Contacts</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalContacts}</div>
            <p className="text-xs text-muted-foreground">Total members in the system.</p>
          </CardContent>
        </Card>
         <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Contact Groups</CardTitle>
            <FolderKanban className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalGroups}</div>
            <p className="text-xs text-muted-foreground">Total groups created.</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Delivery Rate</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{deliveryRate.toFixed(1)}%</div>
            <p className="text-xs text-muted-foreground">Based on all sent messages.</p>
          </CardContent>
        </Card>
      </div>

       {reports.length === 0 && (
         <Card className="flex flex-col items-center justify-center text-center gap-4 py-16 px-4">
            <FileWarning className="w-16 h-16 text-muted-foreground/50"/>
            <h3 className="font-semibold">No Data Yet</h3>
            <p className="text-muted-foreground">Send your first SMS to see your dashboard data.</p>
             <Button asChild className="mt-4">
                <Link href="/dashboard/send/single">
                Send New SMS
                <ArrowUpRight className="ml-2 h-4 w-4" />
                </Link>
            </Button>
        </Card>
       )}

      {reports.length > 0 && (
         <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>
                  Here are the last 5 messages you sent.
              </CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="hidden sm:table-cell">Date</TableHead>
                      <TableHead>Message</TableHead>
                      <TableHead className="hidden md:table-cell">Type</TableHead>
                      <TableHead className="text-right">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recentReports.map((report) => (
                      <TableRow key={report.id}>
                        <TableCell className="hidden sm:table-cell">{format(report.date.toDate(), "dd MMM, HH:mm")}</TableCell>
                        <TableCell className="max-w-[150px] sm:max-w-[250px] truncate">{report.message}</TableCell>
                        <TableCell className="hidden md:table-cell">
                          <Badge variant="secondary">{report.type}</Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Badge variant={report.status === "Sent" ? "default" : "destructive"}>
                            {report.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
            </CardContent>
        </Card>
      )}
    </div>
  );
}


function DashboardSkeleton() {
    return (
        <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Messages Sent</CardTitle>
                        <MessageSquare className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <Skeleton className="h-8 w-24 mb-2" />
                        <Skeleton className="h-4 w-32" />
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Contacts</CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                         <Skeleton className="h-8 w-16 mb-2" />
                         <Skeleton className="h-4 w-28" />
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Contact Groups</CardTitle>
                        <FolderKanban className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                         <Skeleton className="h-8 w-10 mb-2" />
                         <Skeleton className="h-4 w-32" />
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Delivery Rate</CardTitle>
                        <CheckCircle className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <Skeleton className="h-8 w-20 mb-2" />
                        <Skeleton className="h-4 w-40" />
                    </CardContent>
                </Card>
            </div>
             <Card>
                <CardHeader>
                  <CardTitle>Recent Activity</CardTitle>
                  <CardDescription>
                      Here are the last 5 messages you sent.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                </CardContent>
            </Card>
        </div>
    )
}
