
"use client";

import { useEffect, useMemo } from 'react';
import 'react-quill/dist/quill.snow.css';

// This component is no longer used and can be deleted. The logic has been moved
// to `letter-client.tsx` to resolve a persistent client-side rendering issue.
// This file is left to avoid breaking the build if there are any lingering imports,
// but it should be removed in a future cleanup.
export function LetterEditor() {
    return null;
}
