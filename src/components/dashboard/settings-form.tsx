
"use client";

import { useState, useEffect, useRef } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, FormProvider } from "react-hook-form";
import * as z from "zod";
import { Loader2, UploadCloud } from "lucide-react";
import { useFirestoreDocument } from "@/hooks/use-firestore-collection";
import type { HubtelSettings } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { FormDescription, FormField, FormItem, FormLabel, FormMessage, FormControl } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import Image from "next/image";
import { Skeleton } from "../ui/skeleton";

const formSchema = z.object({
  clientId: z.string().min(1, "Client ID is required."),
  clientSecret: z.string().min(1, "Client Secret is required."),
  senderId: z.string().min(3, "Sender ID must be at least 3 characters.").max(11, "Sender ID cannot exceed 11 characters."),
  churchName: z.string().optional(),
  churchLocation: z.string().optional(),
  churchEmail: z.string().email("Please enter a valid email.").optional().or(z.literal("")),
  churchPhone: z.string().optional(),
  churchLogoUrl: z.string().optional(),
});

const SETTINGS_DOC_ID = "hubtel-credentials";

export function SettingsForm() {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const { data: settings, loading, updateData, setData } = useFirestoreDocument<HubtelSettings>("settings", SETTINGS_DOC_ID);
  const logoInputRef = useRef<HTMLInputElement>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      clientId: "",
      clientSecret: "",
      senderId: "",
      churchName: "",
      churchLocation: "",
      churchEmail: "",
      churchPhone: "",
      churchLogoUrl: "",
    },
  });

  useEffect(() => {
    if (settings) {
      form.reset(settings);
    } else if (!loading) { // Only set defaults if not loading and no settings exist
        form.reset({
            clientId: "",
            clientSecret: "",
            senderId: "",
            churchName: "Assemblies of God",
            churchLocation: "Accra, Ghana",
            churchEmail: "info@ag.org",
            churchPhone: "+233...",
            churchLogoUrl: "https://picsum.photos/seed/agsms/200/200",
        })
    }
  }, [settings, form, loading]);
  
  async function handleLogoUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
        const base64string = reader.result as string;
        form.setValue("churchLogoUrl", base64string);
        toast({ title: "Logo Ready", description: "Click 'Save Settings' to apply your new logo." });
        setIsUploading(false);
    };
    reader.onerror = (error) => {
        console.error("Error converting file to base64:", error);
        toast({ variant: "destructive", title: "Upload Failed", description: "Could not process your logo file." });
        setIsUploading(false);
    };
  }


  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);
    
    try {
        if (settings) {
            await updateData(values);
        } else {
            await setData(values as any);
        }

        toast({
            title: "Settings Saved",
            description: "Your settings have been updated successfully.",
        });
    } catch(e) {
        console.error(e);
        toast({
            variant: "destructive",
            title: "Save failed",
            description: "Could not save your settings. Please try again.",
        });
    } finally {
        setIsLoading(false);
    }
  }

  if (loading) {
    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <Skeleton className="h-7 w-1/2" />
                    <Skeleton className="h-4 w-3/4" />
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="space-y-2"><Skeleton className="h-5 w-24" /><Skeleton className="h-10 w-full" /></div>
                    <div className="space-y-2"><Skeleton className="h-5 w-24" /><Skeleton className="h-10 w-full" /></div>
                    <div className="space-y-2"><Skeleton className="h-5 w-24" /><Skeleton className="h-10 w-full" /></div>
                </CardContent>
            </Card>
            <Card>
                <CardHeader>
                    <Skeleton className="h-7 w-1/2" />
                    <Skeleton className="h-4 w-3/4" />
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="space-y-2"><Skeleton className="h-5 w-24" /><Skeleton className="h-24 w-24" /></div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      <div className="space-y-2"><Skeleton className="h-5 w-24" /><Skeleton className="h-10 w-full" /></div>
                      <div className="space-y-2"><Skeleton className="h-5 w-24" /><Skeleton className="h-10 w-full" /></div>
                      <div className="space-y-2"><Skeleton className="h-5 w-24" /><Skeleton className="h-10 w-full" /></div>
                      <div className="space-y-2"><Skeleton className="h-5 w-24" /><Skeleton className="h-10 w-full" /></div>
                    </div>
                </CardContent>
            </Card>
            <Skeleton className="h-10 w-32" />
        </div>
    )
  }
  
  const logoUrl = form.watch("churchLogoUrl");

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Hubtel API Configuration</CardTitle>
            <CardDescription>
              Enter your Client ID, Client Secret, and Sender ID from your Hubtel account. These are required to send SMS.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <FormField control={form.control} name="clientId" render={({ field }) => ( <FormItem><FormLabel>Client ID</FormLabel><FormControl><PasswordInput placeholder="Enter your Client ID" {...field} /></FormControl><FormMessage /></FormItem> )} />
            <FormField control={form.control} name="clientSecret" render={({ field }) => ( <FormItem><FormLabel>Client Secret</FormLabel><FormControl><PasswordInput placeholder="Enter your Client Secret" {...field} /></FormControl><FormMessage /></FormItem> )} />
            <FormField control={form.control} name="senderId" render={({ field }) => ( <FormItem><FormLabel>Sender ID</FormLabel><FormControl><Input placeholder="e.g., AgChurch" {...field} /></FormControl><FormDescription>Max 11 characters.</FormDescription><FormMessage /></FormItem> )} />
          </CardContent>
        </Card>
        
        <Card>
            <CardHeader>
                <CardTitle>Letterhead Configuration</CardTitle>
                <CardDescription>
                    These details will appear on your downloaded PDF and Word documents.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <FormField
                    control={form.control}
                    name="churchLogoUrl"
                    render={() => (
                        <FormItem>
                            <FormLabel>Church Logo</FormLabel>
                            <FormControl>
                                <div className="flex items-center gap-4">
                                   <div className="w-24 h-24 rounded-md border border-dashed flex items-center justify-center bg-muted/50">
                                        {logoUrl ? (
                                            <Image src={logoUrl} alt="Church Logo" width={96} height={96} className="object-contain rounded-md" />
                                        ) : (
                                            <UploadCloud className="w-8 h-8 text-muted-foreground" />
                                        )}
                                   </div>
                                    <Button type="button" variant="outline" onClick={() => logoInputRef.current?.click()} disabled={isUploading}>
                                        {isUploading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                        Upload Logo
                                    </Button>
                                    <Input
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        ref={logoInputRef}
                                        onChange={handleLogoUpload}
                                    />
                                </div>
                            </FormControl>
                            <FormDescription>Recommended size: 200x200 pixels.</FormDescription>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <FormField control={form.control} name="churchName" render={({ field }) => ( <FormItem><FormLabel>Church Name</FormLabel><FormControl><Input placeholder="Assemblies of God" {...field} /></FormControl><FormMessage /></FormItem> )} />
                    <FormField control={form.control} name="churchLocation" render={({ field }) => ( <FormItem><FormLabel>Church Location</FormLabel><FormControl><Input placeholder="Accra, Ghana" {...field} /></FormControl><FormMessage /></FormItem> )} />
                    <FormField control={form.control} name="churchEmail" render={({ field }) => ( <FormItem><FormLabel>Church Email</FormLabel><FormControl><Input placeholder="info@ag.org" {...field} /></FormControl><FormMessage /></FormItem> )} />
                    <FormField control={form.control} name="churchPhone" render={({ field }) => ( <FormItem><FormLabel>Church Phone</FormLabel><FormControl><Input placeholder="+233..." {...field} /></FormControl><FormMessage /></FormItem> )} />
                </div>
            </CardContent>
        </Card>

        <Button type="submit" disabled={isLoading || isUploading} className="w-full sm:w-auto">
          {(isLoading || isUploading) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Save All Settings
        </Button>
      </form>
    </FormProvider>
  );
}
