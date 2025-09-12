
"use server";

import HTMLtoDOCX from 'html-to-docx';
import type { HubtelSettings } from '@/lib/types';
import { Buffer } from 'buffer';

const generateLetterheadHtml = async (settings?: HubtelSettings) => {
    if (!settings?.churchName) return '';

    let logoHtml = '';
    if (settings.churchLogoUrl) {
      // Check if it's a data URI
      if (settings.churchLogoUrl.startsWith('data:image')) {
        logoHtml = `<img src="${settings.churchLogoUrl}" style="width: 80px; height: 80px; float: left; margin-right: 20px;" />`;
      } else {
        // If it's a regular URL, try to fetch and convert to data URI
        try {
          const response = await fetch(settings.churchLogoUrl);
          const contentType = response.headers.get('content-type') || 'image/png';
          const buffer = await response.arrayBuffer();
          const base64 = Buffer.from(buffer).toString('base64');
          const dataUri = `data:${contentType};base64,${base64}`;
          logoHtml = `<img src="${dataUri}" style="width: 80px; height: 80px; float: left; margin-right: 20px;" />`;
        } catch (error) {
          console.error("Error fetching logo for DOCX generation:", error);
          // Fallback to no logo if fetch fails
          logoHtml = '';
        }
      }
    }

    const churchInfoHtml = `
      <div style="text-align: left; margin-left: 100px; margin-bottom: 20px;">
        <h1 style="margin:0;font-size:24px;">${settings.churchName || ''}</h1>
        <p style="margin:0;">${settings.churchLocation || ''}</p>
        <p style="margin:0;">${settings.churchEmail || ''} | ${settings.churchPhone || ''}</p>
      </div>
      <hr style="clear:both;"/>
    `;
    return `<div style="margin-bottom: 30px;">${logoHtml}${churchInfoHtml}</div>`;
}

export async function generateDocx(htmlContent: string, settings?: HubtelSettings): Promise<string> {
    const letterheadHtml = await generateLetterheadHtml(settings);
    const fullHtml = `
        <!DOCTYPE html>
        <html>
        <head><title>Document</title></head>
        <body>
            ${letterheadHtml}
            ${htmlContent}
        </body>
        </html>
    `;

    const fileBuffer = await HTMLtoDOCX(fullHtml, undefined, {
        footer: true,
        pageNumber: true,
    });

    if (fileBuffer instanceof Buffer) {
        return fileBuffer.toString('base64');
    } else if (fileBuffer instanceof Blob) {
        const arrayBuffer = await fileBuffer.arrayBuffer();
        return Buffer.from(arrayBuffer).toString('base64');
    }

    throw new Error('Failed to generate DOCX file.');
}
