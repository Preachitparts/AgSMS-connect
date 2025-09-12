
"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, FormProvider } from "react-hook-form";
import * as z from "zod";
import { Loader2, AlertCircle, Smile } from "lucide-react";
import { Timestamp } from "firebase/firestore";

import { useFirestoreCollection, useFirestoreDocument } from "@/hooks/use-firestore-collection";
import type { Report, HubtelSettings, Member } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import Link from "next/link";
import { sendSms } from "@/ai/flows/send-sms-flow";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import EmojiPicker, { EmojiClickData } from "emoji-picker-react";
import { Combobox } from "../ui/combobox";

const formSchema = z.object({
  message: z.string().min(1, "Message cannot be empty.").max(480, "Message cannot exceed 480 characters."),
  recipient: z.string().min(1, "You must select a recipient."),
});

export function SendSmsForm() {
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const [isLoading, setIsLoading] = useState(false);
  
  const { addData: addReport } = useFirestoreCollection<Report>("reports");
  const { data: settings, loading: settingsLoading } = useFirestoreDocument<HubtelSettings>("settings", "hubtel-credentials");
  const { data: members, loading: membersLoading } = useFirestoreCollection<Member>("members");

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      message: "",
      recipient: "",
    },
  });

  useEffect(() => {
    const recipientPhone = searchParams.get("recipient");
    const recipientName = searchParams.get("name");
    if (recipientPhone) {
        form.setValue("recipient", recipientPhone);
    }
    if (recipientName) {
        form.setValue("message", `Happy birthday, ${recipientName}! Wishing you all the best on your special day.`);
    }
  }, [searchParams, form]);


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

    setIsLoading(true);
    
    try {
        const results = await sendSms({
            from: settings.senderId,
            to: [values.recipient],
            content: values.message,
        });

        const failedSends = results.filter(r => !r.success);

        const newReport: Omit<Report, 'id' | 'createdAt'> = {
          date: Timestamp.now(),
          type: 'Single',
          recipientsCount: 1,
          message: values.message,
          status: failedSends.length > 0 ? "Failed" : "Sent",
          createdAt: Timestamp.now()
        };
        await addReport(newReport as any);
        
        if (failedSends.length > 0) {
            toast({
                variant: "destructive",
                title: "Send Failed",
                description: `Could not send message. Error: ${failedSends[0].error}`,
            });
        } else {
            toast({
                title: "Message Sent!",
                description: `Message has been dispatched for delivery.`,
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
      return <p>Loading configuration...</p>;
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

  if (membersLoading) {
      return <p>Loading members...</p>
  }
  
  const memberOptions = members.map((member) => ({
      value: member.phone,
      label: `${member.firstName} ${member.lastName} (${member.phone})`,
  }));

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <FormField
            control={form.control}
            name="recipient"
            render={({ field }) => (
            <FormItem className="flex flex-col">
                <FormLabel>Select Member</FormLabel>
                <Combobox
                    options={memberOptions}
                    value={field.value}
                    onChange={field.onChange}
                    placeholder="Select a member..."
                    searchPlaceholder="Search for a member..."
                />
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
          Send Message
        </Button>
      </form>
    </FormProvider>
  );
}
