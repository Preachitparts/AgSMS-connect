
"use server";

import HTMLtoDOCX from 'html-to-docx';
import type { HubtelSettings } from '@/lib/types';
import { Buffer } from 'buffer';

const getImageDataUri = async (url: string) => {
    try {
        if (url.startsWith('data:image')) {
            return url;
        }
        const response = await fetch(url, { cache: 'no-store' });
        if (!response.ok) throw new Error(`Failed to fetch image: ${response.statusText}`);
        const contentType = response.headers.get('content-type') || 'image/png';
        const buffer = await response.arrayBuffer();
        const base64 = Buffer.from(buffer).toString('base64');
        return `data:${contentType};base64,${base64}`;
    } catch (error) {
        console.error("Error fetching or converting image:", error);
        return null;
    }
}

export async function generateDocx(htmlContent: string, settings?: HubtelSettings): Promise<string> {
    
    let headerHtml = '';
    let footerHtml = '';
    let watermarkBase64: string | undefined = undefined;

    if (settings) {
        let logoDataUri: string | null = null;
        if (settings.churchLogoUrl) {
            logoDataUri = await getImageDataUri(settings.churchLogoUrl);
            if (logoDataUri) {
                // The watermark requires the base64 string without the data URI prefix.
                watermarkBase64 = logoDataUri.split(',')[1];
            }
        }
        
        headerHtml = `
            <div style="text-align: center; margin-bottom: 20px;">
                ${logoDataUri ? `<img src="${logoDataUri}" style="width: 60px; height: 60px; margin: 0 auto;" />` : ''}
                <h1 style="margin: 10px 0 0 0; font-size: 20px; text-align: center;">${settings.churchName || ''}</h1>
            </div>
            <hr />
        `;

        const footerParts = [settings.churchEmail, settings.churchPhone, settings.churchLocation].filter(Boolean);
        footerHtml = `
            <hr />
            <p style="text-align: center; font-size: 9px; color: #777;">
                ${footerParts.join(' | ')}
            </p>
        `;
    }
    
    const fullHtml = `
        <!DOCTYPE html>
        <html>
        <head><title>Document</title></head>
        <body>
            ${htmlContent}
        </body>
        </html>
    `;

    const fileBuffer = await HTMLtoDOCX(fullHtml, undefined, {
        header: {
            html: headerHtml
        },
        footer: {
            html: footerHtml
        },
        pageNumber: true,
        font: 'Times New Roman',
        fontSize: '12pt',
        margins: {
            top: 720,
            right: 720,
            bottom: 720,
            left: 720,
            header: 360,
            footer: 360,
            gutter: 0
        },
        watermark: watermarkBase64 ? {
            type: 'image',
            base64: watermarkBase64,
            options: {
                // washout: false makes it more visible.
                washout: false, 
                // Center the watermark.
                center: 'h', 
            }
        } : undefined,
    });

    if (fileBuffer instanceof Buffer) {
        return fileBuffer.toString('base64');
    } else if (fileBuffer instanceof Blob) {
        const arrayBuffer = await fileBuffer.arrayBuffer();
        return Buffer.from(arrayBuffer).toString('base64');
    }

    throw new Error('Failed to generate DOCX file.');
}
