
"use client";

import { useState, useEffect } from 'react';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, addDoc, deleteDoc, doc, setDoc, query, orderBy, Timestamp, DocumentReference, getDoc } from 'firebase/firestore';
import type { Member, Group, Report, HubtelSettings, Letter } from '@/lib/types';

type CollectionType = Member | Group | Report | HubtelSettings | Letter;

export function useFirestoreCollection<T extends CollectionType>(collectionName: string) {
    const [data, setData] = useState<T[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const q = query(collection(db, collectionName), orderBy("createdAt", "desc"));

        const unsubscribe = onSnapshot(q, (querySnapshot) => {
            const items: T[] = [];
            querySnapshot.forEach((doc) => {
                items.push({ id: doc.id, ...doc.data() } as T);
            });
            setData(items);
            setLoading(false);
        }, (error) => {
            console.error(`Error fetching collection ${collectionName}: `, error);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [collectionName]);

    const addData = async (item: Omit<T, 'id' | 'createdAt'>): Promise<DocumentReference | null> => {
        try {
            const docWithTimestamp = {
                ...item,
                createdAt: Timestamp.now(),
            };
            const docRef = await addDoc(collection(db, collectionName), docWithTimestamp);
            return docRef;
        } catch (error) {
            console.error("Error adding document: ", error);
            return null;
        }
    };

    const deleteData = async (id: string) => {
        try {
            await deleteDoc(doc(db, collectionName, id));
        } catch (error) {
            console.error("Error deleting document: ", error);
        }
    };

    const updateData = async (id: string, updatedItem: Partial<T>) => {
         try {
            await setDoc(doc(db, collectionName, id), updatedItem, { merge: true });
        } catch (error) {
            console.error("Error updating document: ", error);
        }
    }

    return { data, loading, addData, deleteData, updateData };
}

export function useFirestoreDocument<T>(collectionName: string, documentId: string) {
    const [data, setData] = useState<T | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!documentId) {
            setLoading(false);
            return;
        }
        const docRef = doc(db, collectionName, documentId);

        const unsubscribe = onSnapshot(docRef, (docSnap) => {
            if (docSnap.exists()) {
                setData({ id: docSnap.id, ...docSnap.data() } as T);
            } else {
                // If the document doesn't exist, we should check if we should create it
                // For settings, it's common to not have one until the user saves it
                setData(null);
            }
            setLoading(false);
        }, (error) => {
            console.error("Error fetching document: ", error);
            // This might be a permissions error if the user isn't logged in, which is expected on the login page.
            setLoading(false);
        });

        return () => unsubscribe();
    }, [collectionName, documentId]);

    const updateData = async (updatedItem: Partial<T>) => {
        const docRef = doc(db, collectionName, documentId);
        try {
            await setDoc(docRef, updatedItem, { merge: true });
        } catch (error) {
            console.error("Error updating document: ", error);
        }
    };
    
    const setDocument = async (newItem: Omit<T, 'id' | 'createdAt'>) => {
        const docRef = doc(db, collectionName, documentId);
        try {
             const docWithTimestamp = {
                ...newItem,
                createdAt: Timestamp.now(),
            };
            await setDoc(docRef, docWithTimestamp);
        } catch (error) {
            console.error("Error setting document: ", error);
        }
    };

    return { data, loading, updateData, setData: setDocument };
}
