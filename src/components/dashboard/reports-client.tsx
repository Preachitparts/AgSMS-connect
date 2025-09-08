"use client";

import { useState, useMemo } from "react";
import { useFirestoreCollection } from "@/hooks/use-firestore-collection";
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
import { FileWarning, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const ROWS_PER_PAGE = 10;

export function ReportsClient() {
  const { toast } = useToast();
  const { data: reports, loading, deleteData } = useFirestoreCollection<Report>("reports");
  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = Math.ceil(reports.length / ROWS_PER_PAGE);
  const paginatedReports = useMemo(() => {
    const startIndex = (currentPage - 1) * ROWS_PER_PAGE;
    return reports.slice(startIndex, startIndex + ROWS_PER_PAGE);
  }, [reports, currentPage]);

  const handleDelete = async (reportId: string) => {
    if (!reportId) return;
    await deleteData(reportId);
    toast({
      title: "Report Deleted",
      description: "The SMS report has been successfully deleted.",
    });
  };

  if (loading) {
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
              <TableHead className="hidden md:table-cell">Date</TableHead>
              <TableHead>Message</TableHead>
              <TableHead className="hidden md:table-cell">Type</TableHead>
              <TableHead className="hidden sm:table-cell">Recipients</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedReports.map((report) => (
              <TableRow key={report.id}>
                <TableCell className="font-medium whitespace-nowrap hidden md:table-cell">
                  {format(report.date.toDate(), "dd MMM yyyy, HH:mm")}
                </TableCell>
                <TableCell className="max-w-[150px] sm:max-w-xs truncate">{report.message}</TableCell>
                 <TableCell className="hidden md:table-cell">
                  <Badge variant="secondary">{report.type}</Badge>
                </TableCell>
                <TableCell className="hidden sm:table-cell">{report.recipientsCount}</TableCell>
                <TableCell>
                  <Badge variant={report.status === "Sent" ? "default" : "destructive"}>
                    {report.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                   <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:text-destructive"
                        onClick={() => handleDelete(report.id!)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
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
