
"use client";

import 'react-quill/dist/quill.snow.css';
import { useState, useMemo } from 'react';
import dynamic from 'next/dynamic';
import jsPDF from "jspdf";
import { Button } from '@/components/ui/button';
import { FileDown } from 'lucide-react';
import { useFirestoreDocument } from '@/hooks/use-firestore-collection';
import { HubtelSettings } from '@/lib/types';
import { Skeleton } from '../ui/skeleton';

// Dynamically import ReactQuill to avoid SSR issues
const ReactQuill = dynamic(() => import('react-quill'), { ssr: false });

export function LetterClient() {
  const [content, setContent] = useState('');
  const { data: settings, loading: settingsLoading } = useFirestoreDocument<HubtelSettings>("settings", "hubtel-credentials");

  const modules = useMemo(() => ({
    toolbar: [
      [{ 'header': [1, 2, 3, false] }],
      ['bold', 'italic', 'underline', 'strike'],
      [{'list': 'ordered'}, {'list': 'bullet'}, {'indent': '-1'}, {'indent': '+1'}],
      ['link', 'image'],
      ['clean']
    ],
  }), []);

  const handleDownloadPdf = async () => {
    const doc = new jsPDF();
    const hasLetterhead = settings?.churchName;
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
    
    // Use the HTML plugin to render editor content
    // We need to create a temporary element to render the HTML from the editor
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = content;
    
    // This is a simplified approach. For complex HTML, a more robust
    // HTML-to-PDF library or function might be needed.
    // jsPDF's `html` method is experimental but can work for basic content.
    await doc.html(tempDiv, {
        x: 15,
        y: startY,
        width: 180,
        windowWidth: 650 
    });

    doc.save("letter.pdf");
  };

  if (settingsLoading) {
      return (
          <div className="space-y-4">
              <Skeleton className="h-[200px] w-full" />
              <Skeleton className="h-10 w-40" />
          </div>
      )
  }

  return (
    <div className="space-y-4">
      <div className="bg-white text-black rounded-md">
        <ReactQuill 
          theme="snow" 
          value={content} 
          onChange={setContent}
          modules={modules}
          className="h-[400px] mb-12"
        />
      </div>
      <Button onClick={handleDownloadPdf}>
        <FileDown className="mr-2 h-4 w-4" />
        Download as PDF
      </Button>
    </div>
  );
}
