"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useLocalStorage } from "@/hooks/use-local-storage";
import type { Report } from "@/lib/types";
import { contactLists } from "@/lib/contacts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowUpRight, MessageSquare, Users, CheckCircle, FileWarning } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export function DashboardClient() {
  const [reports] = useLocalStorage<Report[]>("sms-reports", []);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  if (!hydrated) {
    return <DashboardSkeleton />;
  }

  const totalMessagesSent = reports.reduce((acc, report) => acc + report.recipientsCount, 0);
  const totalContacts = new Set(Object.values(contactLists).flatMap(list => list.numbers)).size;
  const sentReports = reports.filter(r => r.status === 'Sent');
  const deliveryRate = reports.length > 0 ? (sentReports.length / reports.length) * 100 : 0;


  return (
    <>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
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
            <p className="text-xs text-muted-foreground">Unique phone numbers.</p>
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
         <Card className="flex flex-col items-center justify-center text-center gap-4 py-16">
            <FileWarning className="w-16 h-16 text-muted-foreground/50"/>
            <h3 className="font-semibold">No Data Yet</h3>
            <p className="text-muted-foreground">Send your first SMS to see your dashboard data.</p>
             <Button asChild className="mt-4">
                <Link href="/dashboard/send">
                Send New SMS
                <ArrowUpRight className="ml-2 h-4 w-4" />
                </Link>
            </Button>
        </Card>
       )}

      {reports.length > 0 && (
         <Card>
            <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>
                Get started by sending a message or managing your settings.
            </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col sm:flex-row gap-4">
            <Button asChild>
                <Link href="/dashboard/send">
                Send New SMS
                <ArrowUpRight className="ml-2 h-4 w-4" />
                </Link>
            </Button>
            <Button variant="secondary" asChild>
                <Link href="/dashboard/reports">
                View Reports
                </Link>
            </Button>
            </CardContent>
        </Card>
      )}
    </>
  );
}


function DashboardSkeleton() {
    return (
        <>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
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
                <CardTitle>Quick Actions</CardTitle>
                <CardDescription>
                    Get started by sending a message or managing your settings.
                </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col sm:flex-row gap-4">
                    <Button disabled><Skeleton className="h-5 w-32" /></Button>
                    <Button variant="secondary" disabled><Skeleton className="h-5 w-24" /></Button>
                </CardContent>
            </Card>
        </>
    )
}
