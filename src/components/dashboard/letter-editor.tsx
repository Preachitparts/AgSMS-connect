
"use client";

import React from 'react';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';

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

    