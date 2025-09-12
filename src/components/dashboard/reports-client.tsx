
"use client";

import { useState, useMemo } from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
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
import { FileWarning, Trash2, Download, FileDown } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";

const ROWS_PER_PAGE = 10;

export function ReportsClient() {
  const { toast } = useToast();
  const { data: reports, loading, deleteData } = useFirestoreCollection<Report>("reports");
  const [currentPage, setCurrentPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");

  const filteredReports = useMemo(() => {
    return reports
      .filter((report) => {
        const statusMatch = statusFilter === "all" || report.status.toLowerCase() === statusFilter;
        const typeMatch = typeFilter === "all" || report.type.toLowerCase() === typeFilter;
        return statusMatch && typeMatch;
      })
  }, [reports, statusFilter, typeFilter]);

  const totalPages = Math.ceil(filteredReports.length / ROWS_PER_PAGE);
  const paginatedReports = useMemo(() => {
    const startIndex = (currentPage - 1) * ROWS_PER_PAGE;
    return filteredReports.slice(startIndex, startIndex + ROWS_PER_PAGE);
  }, [filteredReports, currentPage]);

  const handleDelete = async (reportId: string) => {
    if (!reportId) return;
    await deleteData(reportId);
    toast({
      title: "Report Deleted",
      description: "The SMS report has been successfully deleted.",
    });
  };

  const downloadPDF = () => {
    const doc = new jsPDF();
    autoTable(doc, {
      head: [['Date', 'Message', 'Type', 'Recipients', 'Status']],
      body: filteredReports.map(r => [
        format(r.date.toDate(), "dd MMM yyyy, HH:mm"),
        r.message,
        r.type,
        r.recipientsCount,
        r.status
      ]),
    });
    doc.save("sms_reports.pdf");
  }

  const downloadExcel = () => {
    const worksheet = XLSX.utils.json_to_sheet(
        filteredReports.map(r => ({
            Date: format(r.date.toDate(), "dd MMM yyyy, HH:mm"),
            Message: r.message,
            Type: r.type,
            Recipients: r.recipientsCount,
            Status: r.status
        }))
    );
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Reports");
    XLSX.writeFile(workbook, "sms_reports.xlsx");
  };


  if (loading) {
    return <div>Loading reports...</div>;
  }
  
  if (reports.length === 0 && !loading) {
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
      <Card>
        <CardContent className="p-4 flex flex-col sm:flex-row items-center gap-4">
           <div className="flex items-center gap-4 w-full sm:w-auto">
             <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full sm:w-[180px]">
                    <SelectValue placeholder="Filter by Status" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="sent">Sent</SelectItem>
                    <SelectItem value="failed">Failed</SelectItem>
                </SelectContent>
            </Select>
             <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="w-full sm:w-[180px]">
                    <SelectValue placeholder="Filter by Type" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="single">Single</SelectItem>
                    <SelectItem value="bulk">Bulk</SelectItem>
                    <SelectItem value="manual">Manual</SelectItem>
                </SelectContent>
            </Select>
           </div>
           <div className="ml-auto flex items-center gap-2 w-full sm:w-auto">
             <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="outline" className="w-full">
                        <FileDown className="mr-2 h-4 w-4" />
                        Download
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                    <DropdownMenuItem onClick={downloadPDF}>Download as PDF</DropdownMenuItem>
                    <DropdownMenuItem onClick={downloadExcel}>Download as Excel</DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
           </div>
        </CardContent>
      </Card>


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
