
"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, FormProvider } from "react-hook-form";
import * as z from "zod";
import { Loader2, AlertCircle, Smile } from "lucide-react";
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
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import EmojiPicker, { EmojiClickData } from "emoji-picker-react";

const formSchema = z.object({
  message: z.string().min(1, "Message cannot be empty.").max(480, "Message cannot exceed 480 characters."),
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

  function handleEmojiClick(emojiData: EmojiClickData) {
    form.setValue("message", form.getValues("message") + emojiData.emoji);
  }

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
    
    try {
      const results = await sendSms({
          from: settings.senderId,
          to: numbers,
          content: values.message,
      });

      const successfulSends = results.filter(r => r.success).length;
      const failedSends = results.length - successfulSends;

      const newReport: Omit<Report, 'id' | 'createdAt'> = {
        date: Timestamp.now(),
        type: 'Manual',
        recipientsCount: results.length,
        message: values.message,
        status: failedSends > 0 ? "Failed" : "Sent",
        createdAt: Timestamp.now()
      };
      await addReport(newReport as any);

      if (failedSends > 0) {
          toast({
              variant: "destructive",
              title: "Partial Failure",
              description: `${successfulSends} sent, ${failedSends} failed. Check the console for details.`,
          });
      } else {
          toast({
              title: "All Messages Sent!",
              description: `${successfulSends} message(s) have been dispatched for delivery.`,
          });
          form.reset();
      }
    } catch (error: any) {
        toast({
            variant: "destructive",
            title: "An Error Occurred",
            description: error.message || "An unexpected error occurred. Please try again.",
        });
    } finally {
        setIsLoading(false);
    }
  }

  if (settingsLoading) {
      return <p>Loading configuration...</p>
  }

  if (!isConfigured) {
    return (
        <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>API Not Configured</AlertTitle>            <AlertDescription>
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
              <div className="flex items-center justify-between">
                <FormLabel>Message</FormLabel>
                <Popover>
                    <PopoverTrigger asChild>
                        <Button variant="outline" size="icon" className="h-7 w-7">
                            <Smile className="h-4 w-4"/>
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                        <EmojiPicker onEmojiClick={handleEmojiClick} />
                    </PopoverContent>
                </Popover>
              </div>
              <FormControl>
                <Textarea placeholder="Type your message here..." className="min-h-[120px]" {...field} />
              </FormControl>
              <div className="text-right text-sm text-muted-foreground">
                {messageValue.length}/480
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
