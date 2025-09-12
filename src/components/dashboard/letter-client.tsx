
"use client";

import { useState, useMemo, useEffect } from 'react';
import jsPDF from "jspdf";
import { saveAs } from 'file-saver';
import { Button } from '@/components/ui/button';
import { FileDown, Plus, MoreHorizontal, Edit, Trash2, FileWarning, Sparkles, Loader2 } from 'lucide-react';
import { useFirestoreCollection, useFirestoreDocument } from '@/hooks/use-firestore-collection';
import type { HubtelSettings, Letter } from '@/lib/types';
import { Skeleton } from '../ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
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
import { DialogFooter } from '../ui/dialog';
import { generateDocx } from '@/app/actions/generate-docx';
import { Textarea } from '../ui/textarea';
import { generateLetter } from '@/ai/flows/generate-letter-flow';
import dynamic from 'next/dynamic';
import 'react-quill/dist/quill.snow.css';

const LetterEditor = dynamic(() => import('./letter-editor').then(mod => mod.LetterEditor), { 
    ssr: false,
    loading: () => <Skeleton className="h-[300px] w-full" />
});


export function LetterClient() {
  const { toast } = useToast();
  const { data: letters, addData, updateData, deleteData, loading: lettersLoading } = useFirestoreCollection<Letter>("letters");
  const { data: settings, loading: settingsLoading } = useFirestoreDocument<HubtelSettings>("settings", "hubtel-credentials");

  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isAiGeneratorOpen, setIsAiGeneratorOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [editingLetter, setEditingLetter] = useState<Letter | null>(null);
  const [letterName, setLetterName] = useState("");
  const [letterContent, setLetterContent] = useState("");
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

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

  async function handleGenerateAiLetter() {
      if (!aiPrompt.trim()) {
          toast({ variant: 'destructive', title: "Prompt cannot be empty." });
          return;
      }
      setIsGenerating(true);
      try {
          const result = await generateLetter({ prompt: aiPrompt });
          setLetterContent(result.htmlContent);
          setIsAiGeneratorOpen(false);
          setAiPrompt("");
          toast({ title: 'AI Letter Generated', description: 'You can now edit and save the letter.'});
      } catch (error) {
          console.error("AI Generation Error:", error);
          toast({ variant: 'destructive', title: 'AI Generation Failed', description: 'Could not generate the letter. Please try again.'});
      } finally {
          setIsGenerating(false);
      }
  }


  async function handleSaveLetter() {
    if (!letterName.trim()) {
        toast({ variant: "destructive", title: "Document name is required." });
        return;
    }

    const letterData: Omit<Letter, 'id' | 'createdAt'> = {
        name: letterName,
        content: letterContent,
        createdAt: Timestamp.now(),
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

  const handleDownload = async (format: "pdf" | "docx", letter: Letter) => {
    if (format === 'docx') {
        try {
            const base64string = await generateDocx(letter.content, settings || undefined);
            const byteCharacters = atob(base64string);
            const byteNumbers = new Array(byteCharacters.length);
            for (let i = 0; i < byteCharacters.length; i++) {
                byteNumbers[i] = byteCharacters.charCodeAt(i);
            }
            const byteArray = new Uint8Array(byteNumbers);
            const blob = new Blob([byteArray], {type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
            saveAs(blob, `${letter.name}.docx`);
            toast({ title: "DOCX Download Started" });
        } catch (error) {
            console.error("Error generating DOCX:", error);
            toast({ variant: "destructive", title: "Failed to generate .docx" });
        }
        return;
    }

    // PDF Generation
    const doc = new jsPDF();
    const hasLetterhead = settings?.churchName;
    let startY = 20;

     // Watermark
    if (settings?.churchLogoUrl) {
        const watermarkUri = await getImageDataUri(settings.churchLogoUrl);
        if (watermarkUri) {
            try {
                const imgProps = doc.getImageProperties(watermarkUri);
                const docWidth = doc.internal.pageSize.getWidth();
                const docHeight = doc.internal.pageSize.getHeight();
                const ratio = imgProps.width / imgProps.height;
                let imgWidth = docWidth * 0.75;
                let imgHeight = imgWidth / ratio;
                
                if (imgHeight > docHeight * 0.75) {
                    imgHeight = docHeight * 0.75;
                    imgWidth = imgHeight * ratio;
                }
                
                const x = (docWidth - imgWidth) / 2;
                const y = (docHeight - imgHeight) / 2;

                doc.addImage(watermarkUri, 'PNG', x, y, imgWidth, imgHeight, undefined, 'FAST', 0.15);
            } catch (e) {
                console.error("Error adding watermark to PDF", e);
            }
        }
    }


    if (hasLetterhead) {
         if (settings.churchLogoUrl) {
            const logoUri = await getImageDataUri(settings.churchLogoUrl);
            if (logoUri) {
                try {
                    doc.addImage(logoUri, 'PNG', doc.internal.pageSize.getWidth() / 2 - 10, 15, 20, 20);
                } catch (e) { console.error("Error loading logo for PDF", e); }
            }
        }
        doc.setFontSize(18);
        doc.text(settings.churchName!, doc.internal.pageSize.getWidth() / 2, 45, { align: 'center' });
        doc.line(15, 50, doc.internal.pageSize.getWidth() - 15, 50);
        startY = 60;
    }
    
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = letter.content;
    
    await doc.html(tempDiv, {
        x: 15,
        y: startY,
        width: 180,
        windowWidth: 650 
    });

    if (hasLetterhead) {
        const pageCount = doc.getNumberOfPages();
        for (let i = 1; i <= pageCount; i++) {
            doc.setPage(i);
            const pageHeight = doc.internal.pageSize.getHeight();
            doc.setFontSize(8);
            doc.line(15, pageHeight - 25, doc.internal.pageSize.getWidth() - 15, pageHeight - 25);
            const footerParts = [settings.churchEmail, settings.churchPhone, settings.churchLocation].filter(Boolean);
            doc.text(footerParts.join(' | '), doc.internal.pageSize.getWidth() / 2, pageHeight - 15, { align: 'center'});
        }
    }


    doc.save(`${letter.name}.pdf`);
  };

  async function getImageDataUri(url: string) {
    try {
        if (url.startsWith('data:image')) {
            return url;
        }
        const response = await fetch(url, { cache: 'no-store' });
        if (!response.ok) throw new Error(`Failed to fetch image: ${response.statusText}`);
        const contentType = response.headers.get('content-type') || 'image/png';
        const buffer = await response.arrayBuffer();
        const base64 = btoa(new Uint8Array(buffer).reduce((data, byte) => data + String.fromCharCode(byte), ''));
        return `data:${contentType};base64,${base64}`;
    } catch (error) {
        console.error("Error fetching or converting image:", error);
        return null;
    }
}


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
            <Dialog open={isEditorOpen} onOpenChange={setIsEditorOpen}>
                <DialogTrigger asChild>
                    <Button onClick={handleOpenNew}>
                    <Plus className="mr-2 h-4 w-4" />
                    New Document
                    </Button>
                </DialogTrigger>
                <DialogContent className="max-w-4xl h-[90vh] flex flex-col">
                    <DialogHeader>
                        <DialogTitle>{editingLetter ? 'Edit Document' : 'Create New Document'}</DialogTitle>
                    </DialogHeader>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Input 
                            placeholder="Enter document name..."
                            value={letterName}
                            onChange={(e) => setLetterName(e.target.value)}
                        />
                         <div className="flex justify-end">
                             <Dialog open={isAiGeneratorOpen} onOpenChange={setIsAiGeneratorOpen}>
                                <DialogTrigger asChild>
                                    <Button variant="outline" size="sm">
                                        <Sparkles className="mr-2 h-4 w-4" />
                                        Generate with AI
                                    </Button>
                                </DialogTrigger>
                                <DialogContent>
                                    <DialogHeader>
                                        <DialogTitle>Generate Letter with AI</DialogTitle>
                                        <DialogDescription>
                                            Describe the letter you want to generate. Be as specific as you can.
                                        </DialogDescription>
                                    </DialogHeader>
                                    <div className="space-y-2">
                                        <Textarea 
                                            placeholder="e.g., A welcome letter for new members joining the church"
                                            value={aiPrompt}
                                            onChange={(e) => setAiPrompt(e.target.value)}
                                            rows={4}
                                        />
                                    </div>
                                    <DialogFooter>
                                        <Button onClick={handleGenerateAiLetter} disabled={isGenerating}>
                                            {isGenerating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                            Generate
                                        </Button>
                                    </DialogFooter>
                                </DialogContent>
                            </Dialog>
                        </div>
                    </div>
                     <div className="flex-grow min-h-0">
                        {isClient && (
                            <LetterEditor
                                value={letterContent}
                                onChange={setLetterContent}
                            />
                        )}
                     </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsEditorOpen(false)}>Cancel</Button>
                        <Button onClick={handleSaveLetter}>{editingLetter ? 'Save Changes' : 'Save Document'}</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
        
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

    
