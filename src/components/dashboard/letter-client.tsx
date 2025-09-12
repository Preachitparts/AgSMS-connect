
"use client";

import 'react-quill/dist/quill.snow.css';
import { useState, useMemo } from 'react';
import dynamic from 'next/dynamic';
import jsPDF from "jspdf";
import { saveAs } from 'file-saver';
import HTMLtoDOCX from 'html-to-docx';
import { Button } from '@/components/ui/button';
import { FileDown, Plus, MoreHorizontal, Edit, Trash2, FileWarning } from 'lucide-react';
import { useFirestoreCollection, useFirestoreDocument } from '@/hooks/use-firestore-collection';
import { HubtelSettings, Letter } from '@/lib/types';
import { Skeleton } from '../ui/skeleton';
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
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Timestamp } from 'firebase/firestore';
import { format } from 'date-fns';


const ReactQuill = dynamic(() => import('react-quill'), { ssr: false });

export function LetterClient() {
  const { toast } = useToast();
  const { data: letters, addData, updateData, deleteData, loading: lettersLoading } = useFirestoreCollection<Letter>("letters");
  const { data: settings, loading: settingsLoading } = useFirestoreDocument<HubtelSettings>("settings", "hubtel-credentials");

  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingLetter, setEditingLetter] = useState<Letter | null>(null);
  const [letterName, setLetterName] = useState("");
  const [letterContent, setLetterContent] = useState("");

  const modules = useMemo(() => ({
    toolbar: [
      [{ 'header': [1, 2, 3, false] }],
      ['bold', 'italic', 'underline', 'strike'],
      [{'list': 'ordered'}, {'list': 'bullet'}, {'indent': '-1'}, {'indent': '+1'}],
      ['link', 'image'],
      ['clean']
    ],
  }), []);

  function handleOpenNew() {
    setEditingLetter(null);
    setLetterName("");
    setLetterContent("");
    setIsEditorOpen(true);
  }
  
  function handleOpenEdit(letter: Letter) {
    setEditingLetter(letter);
    setLetterName(letter.name);
    setLetterContent(letter.content);
    setIsEditorOpen(true);
  }

  async function handleSaveLetter() {
    if (!letterName.trim()) {
        toast({ variant: "destructive", title: "Document name is required." });
        return;
    }

    const letterData: Omit<Letter, 'id' | 'createdAt'> = {
        name: letterName,
        content: letterContent,
    };

    if (editingLetter) {
        await updateData(editingLetter.id!, letterData);
        toast({ title: "Document Updated", description: `"${letterName}" has been saved.` });
    } else {
        await addData(letterData as any);
        toast({ title: "Document Saved", description: `"${letterName}" has been created.` });
    }
    
    setIsEditorOpen(false);
    setEditingLetter(null);
    setLetterName("");
    setLetterContent("");
  }
  
  async function handleDeleteLetter(letterId: string) {
      await deleteData(letterId);
      toast({ title: "Document Deleted" });
  }

  const generateLetterheadHtml = async () => {
    let logoHtml = '';
    if (settings?.churchLogoUrl) {
      try {
        const response = await fetch(settings.churchLogoUrl);
        const blob = await response.blob();
        const reader = new FileReader();
        logoHtml = await new Promise<string>((resolve, reject) => {
          reader.onload = () => resolve(`<img src="${reader.result as string}" style="width: 80px; height: 80px; float: left; margin-right: 20px;" />`);
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
      } catch (e) {
        console.error("Error loading logo for docx", e);
      }
    }
    const churchInfoHtml = `
      <div style="text-align: left; margin-left: 100px; margin-bottom: 20px;">
        <h1 style="margin:0;font-size:24px;">${settings?.churchName || ''}</h1>
        <p style="margin:0;">${settings?.churchLocation || ''}</p>
        <p style="margin:0;">${settings?.churchEmail || ''} | ${settings?.churchPhone || ''}</p>
      </div>
      <hr style="clear:both;"/>
    `;
    return `<div style="margin-bottom: 30px;">${logoHtml}${churchInfoHtml}</div>`;
  }

  const handleDownload = async (format: "pdf" | "docx", letter: Letter) => {
    const doc = new jsPDF();
    const hasLetterhead = settings?.churchName;

    if (format === 'docx') {
        const letterheadHtml = hasLetterhead ? await generateLetterheadHtml() : '';
        const fullHtml = `
            <!DOCTYPE html>
            <html>
            <head><title>${letter.name}</title></head>
            <body>
                ${letterheadHtml}
                ${letter.content}
            </body>
            </html>
        `;

        try {
            const fileBuffer = await HTMLtoDOCX(fullHtml, undefined, {
                footer: true,
                pageNumber: true,
            });
            saveAs(fileBuffer as Blob, `${letter.name}.docx`);
            toast({ title: "DOCX Download Started" });
        } catch (error) {
            console.error("Error generating DOCX:", error);
            toast({ variant: "destructive", title: "Failed to generate .docx" });
        }
        return;
    }

    // PDF Generation
    let startY = 20;
    if (hasLetterhead) {
        if (settings.churchLogoUrl) {
            try {
              const response = await fetch(settings.churchLogoUrl);
              const blob = await response.blob();
              const reader = new FileReader();
              await new Promise<void>((resolve, reject) => {
                  reader.onload = () => {
                      doc.addImage(reader.result as string, 'PNG', 15, 15, 30, 30);
                      resolve();
                  };
                  reader.onerror = reject;
                  reader.readAsDataURL(blob);
              });
            } catch (e) { console.error("Error loading logo for PDF", e); }
        }
        doc.setFontSize(18);
        doc.text(settings.churchName!, 50, 25);
        doc.setFontSize(10);
        doc.text(settings.churchLocation!, 50, 32);
        doc.text(`${settings.churchEmail} | ${settings.churchPhone}`, 50, 39);
        doc.line(15, 50, 195, 50);
        startY = 65;
    }
    
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = letter.content;
    
    await doc.html(tempDiv, {
        x: 15,
        y: startY,
        width: 180,
        windowWidth: 650 
    });

    doc.save(`${letter.name}.pdf`);
  };

  if (lettersLoading || settingsLoading) {
      return (
          <div className="space-y-4">
              <Skeleton className="h-10 w-40 ml-auto" />
              <Skeleton className="h-[200px] w-full" />
          </div>
      )
  }

  return (
    <div className="space-y-4">
        <div className="flex justify-end">
             <Button onClick={handleOpenNew}>
              <Plus className="mr-2 h-4 w-4" />
              New Document
            </Button>
        </div>
        
        <Dialog open={isEditorOpen} onOpenChange={setIsEditorOpen}>
            <DialogContent className="max-w-4xl h-[90vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle>{editingLetter ? 'Edit Document' : 'Create New Document'}</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 flex-grow flex flex-col min-h-0">
                    <Input 
                        placeholder="Enter document name..."
                        value={letterName}
                        onChange={(e) => setLetterName(e.target.value)}
                    />
                    <div className="bg-white text-black rounded-md flex-grow min-h-0 pb-12">
                        <ReactQuill 
                            theme="snow" 
                            value={letterContent} 
                            onChange={setLetterContent}
                            modules={modules}
                            className="h-full"
                        />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => setIsEditorOpen(false)}>Cancel</Button>
                    <Button onClick={handleSaveLetter}>{editingLetter ? 'Save Changes' : 'Save Document'}</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>


       <div className="rounded-md border">
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead className="w-[50px]">#</TableHead>
                    <TableHead>Document Name</TableHead>
                    <TableHead>Date Created</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {letters.length > 0 ? (
                    letters.map((letter, index) => (
                        <TableRow key={letter.id}>
                            <TableCell>{index + 1}</TableCell>
                            <TableCell className="font-medium">{letter.name}</TableCell>
                            <TableCell>{format(letter.createdAt.toDate(), "dd MMMM, yyyy")}</TableCell>
                            <TableCell className="text-right">
                               <AlertDialog>
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" size="icon">
                                                <MoreHorizontal className="h-4 w-4" />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                            <DropdownMenuItem onClick={() => handleOpenEdit(letter)}>
                                                <Edit className="mr-2 h-4 w-4" /> Edit
                                            </DropdownMenuItem>
                                            <DropdownMenuItem onSelect={(e) => e.preventDefault()} onClick={() => handleDownload('pdf', letter)}>
                                                <FileDown className="mr-2 h-4 w-4" /> Download PDF
                                            </DropdownMenuItem>
                                             <DropdownMenuItem onSelect={(e) => e.preventDefault()} onClick={() => handleDownload('docx', letter)}>
                                                <FileDown className="mr-2 h-4 w-4" /> Download Word
                                            </DropdownMenuItem>
                                            <AlertDialogTrigger asChild>
                                                <DropdownMenuItem className="text-destructive focus:bg-destructive/10 focus:text-destructive">
                                                    <Trash2 className="mr-2 h-4 w-4" /> Delete
                                                </DropdownMenuItem>
                                            </AlertDialogTrigger>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                    <AlertDialogContent>
                                        <AlertDialogHeader>
                                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                            <AlertDialogDescription>
                                                This will permanently delete "{letter.name}".
                                            </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                            <AlertDialogAction onClick={() => handleDeleteLetter(letter.id!)} className="bg-destructive hover:bg-destructive/90">Delete</AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            </TableCell>
                        </TableRow>
                    ))
                ) : (
                    <TableRow>
                        <TableCell colSpan={4} className="h-24 text-center">
                            <div className="flex flex-col items-center justify-center gap-2">
                                <FileWarning className="w-8 h-8 text-muted-foreground"/>
                                <p className="font-medium">No documents created yet.</p>
                                <p className="text-muted-foreground">Click "New Document" to get started.</p>
                            </div>
                        </TableCell>
                    </TableRow>
                )}
            </TableBody>
        </Table>
       </div>
    </div>
  );
}
