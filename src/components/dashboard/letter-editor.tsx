
"use client";

import React from 'react';
import 'react-quill/dist/quill.snow.css';

// Dynamically import ReactQuill to ensure it's client-side only
const ReactQuill = typeof window === 'object' ? require('react-quill') : () => false;

interface LetterEditorProps {
    value: string;
    onChange: (value: string) => void;
}

export function LetterEditor({ value, onChange }: LetterEditorProps) {
    const modules = {
        toolbar: [
            [{ 'header': [1, 2, 3, false] }],
            ['bold', 'italic', 'underline', 'strike'],
            [{'align': []}],
            [{'list': 'ordered'}, {'list': 'bullet'}],
            [{ 'color': [] }, { 'background': [] }],
            ['link'],
            ['clean']
        ],
    };

    const formats = [
        'header',
        'bold', 'italic', 'underline', 'strike',
        'align',
        'list', 'bullet',
        'color', 'background',
        'link'
    ];

    if (!ReactQuill) {
        return null;
    }

    return (
        <div className="h-full w-full bg-background text-foreground">
            <ReactQuill 
                theme="snow" 
                value={value} 
                onChange={onChange}
                modules={modules}
                formats={formats}
                className="h-[calc(100%-42px)]"
            />
        </div>
    );
}
