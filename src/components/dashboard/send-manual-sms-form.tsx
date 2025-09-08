
"use client";

import { useState, useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, FormProvider } from "react-hook-form";
import * as z from "zod";
import { Loader2, AlertCircle } from "lucide-react";
import { Timestamp } from "firebase/firestore";

import { useFirestoreCollection, useFirestoreDocument } from "@/hooks/use-firestore-collection";
import type { Report, HubtelSettings } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import Link from "next/link";
import { sendSms } from "@/ai/flows/send-sms-flow";

const formSchema = z.object({
  message: z.string().min(1, "Message cannot be empty.").max(160, "Message cannot exceed 160 characters."),
  manualNumbers: z.string().min(1, "Please enter at least one phone number."),
});

export function SendManualSmsForm() {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  
  const { addData: addReport } = useFirestoreCollection<Report>("reports");
  const { data: settings, loading: settingsLoading } = useFirestoreDocument<HubtelSettings>("settings", "hubtel-credentials");

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      message: "",
      manualNumbers: "",
    },
  });

  const messageValue = form.watch("message");
  const isConfigured = settings && settings.clientId && settings.clientSecret && settings.senderId;

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!isConfigured) {
        toast({ variant: "destructive", title: "API Not Configured", description: "Please configure your Hubtel API credentials in settings." });
        return;
    }

    const numbers = values.manualNumbers.split(',').map(n => n.trim()).filter(n => n);
    if (numbers.length === 0 || numbers.some(n => !/^\+?[1-9]\d{1,14}$/.test(n))) {
        form.setError("manualNumbers", { type: "manual", message: "Please enter valid, comma-separated phone numbers." });
        return;
    }

    if (numbers.length > 100) {
      toast({
        variant: "destructive",
        title: "Limit Exceeded",
        description: "You can only send to a maximum of 100 numbers at a time in this version.",
      });
      return;
    }

    setIsLoading(true);
    
    const success = await sendSms({
        clientId: settings.clientId,
        clientSecret: settings.clientSecret,
        from: settings.senderId,
        to: numbers,
        content: values.message,
    });

    const newReport: Omit<Report, 'id' | 'createdAt'> = {
      date: Timestamp.now(),
      type: 'Manual',
      recipientsCount: numbers.length,
      message: values.message,
      status: success ? "Sent" : "Failed",
      createdAt: Timestamp.now()
    };
    await addReport(newReport as any);
    
    if (success) {
        toast({
            title: "Message Sent!",
            description: `${numbers.length} message(s) have been dispatched for delivery.`,
        });
        form.reset();
    } else {
         toast({
            variant: "destructive",
            title: "Send Failed",
            description: "Could not send the message. Please check your API settings and Hubtel account.",
        });
    }
    
    setIsLoading(false);
  }

  if (settingsLoading) {
      return <p>Loading configuration...</p>
  }

  if (!isConfigured) {
    return (
        <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>API Not Configured</AlertTitle>
            <AlertDescription>
                You must configure your Hubtel API credentials before you can send messages.
                <Button asChild variant="link" className="p-0 h-auto ml-2">
                    <Link href="/dashboard/settings">Go to Settings</Link>
                </Button>
            </AlertDescription>
        </Alert>
    )
  }

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <FormField
            control={form.control}
            name="manualNumbers"
            render={({ field }) => (
            <FormItem>
                <FormLabel>Phone Numbers</FormLabel>
                <FormControl>
                <Textarea placeholder="Enter numbers separated by commas, e.g., +233244..., +233555..." {...field} />
                </FormControl>
                <FormMessage />
            </FormItem>
            )}
        />
        <FormField
          control={form.control}
          name="message"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Message</FormLabel>
              <FormControl>
                <Textarea placeholder="Type your message here..." className="min-h-[120px]" {...field} />
              </FormControl>
              <div className="text-right text-sm text-muted-foreground">
                {messageValue.length}/160
              </div>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <Button type="submit" disabled={isLoading}>
          {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Send Manual Message
        </Button>      
      </form>
    </FormProvider>
  );
}
