"use client";

import { useState, useEffect, useMemo } from "react";
import { useLocalStorage } from "@/hooks/use-local-storage";
import type { Report } from "@/lib/types";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { FileWarning } from "lucide-react";

const ROWS_PER_PAGE = 10;

export function ReportsClient() {
  const [reports] = useLocalStorage<Report[]>("sms-reports", []);
  const [hydrated, setHydrated] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    setHydrated(true);
  }, []);

  const totalPages = Math.ceil(reports.length / ROWS_PER_PAGE);
  const paginatedReports = useMemo(() => {
    const startIndex = (currentPage - 1) * ROWS_PER_PAGE;
    return reports.slice(startIndex, startIndex + ROWS_PER_PAGE);
  }, [reports, currentPage]);

  if (!hydrated) {
    return <div>Loading reports...</div>;
  }
  
  if (reports.length === 0) {
    return (
        <div className="flex flex-col items-center justify-center text-center gap-4 py-16">
            <FileWarning className="w-16 h-16 text-muted-foreground/50"/>
            <h3 className="font-semibold">No Reports Found</h3>
            <p className="text-muted-foreground">It looks like you haven't sent any messages yet.</p>
        </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Recipients</TableHead>
              <TableHead>Message</TableHead>
              <TableHead className="text-right">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedReports.map((report) => (
              <TableRow key={report.id}>
                <TableCell className="font-medium whitespace-nowrap">
                  {format(new Date(report.date), "dd MMM yyyy, HH:mm")}
                </TableCell>
                <TableCell>
                  <Badge variant="secondary">{report.type}</Badge>
                </TableCell>
                <TableCell>{report.recipientsCount}</TableCell>
                <TableCell className="max-w-xs truncate">{report.message}</TableCell>
                <TableCell className="text-right">
                  <Badge variant={report.status === "Sent" ? "default" : "destructive"}>
                    {report.status}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
       <div className="flex items-center justify-between">
        <div className="text-sm text-muted-foreground">
          Page {currentPage} of {totalPages}
        </div>
        <div className="flex items-center gap-2">
            <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
            >
                Previous
            </Button>
            <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
            >
                Next
            </Button>
        </div>
      </div>
    </div>
  );
}
