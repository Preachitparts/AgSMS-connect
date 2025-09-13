
"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, FormProvider } from "react-hook-form";
import * as z from "zod";
import { Loader2, AlertCircle, Smile } from "lucide-react";
import { Timestamp } from "firebase/firestore";

import { useFirestoreCollection } from "@/hooks/use-firestore-collection";
import type { Report, Group, Member } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import Link from "next/link";
import { sendHubtelSms } from "@/lib/hubtel-api";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import EmojiPicker, { EmojiClickData } from "emoji-picker-react";
import { Combobox } from "../ui/combobox";

const formSchema = z.object({
  message: z.string().min(1, "Message cannot be empty.").max(480, "Message cannot exceed 480 characters."),
  groupId: z.string().min(1, "Please select a contact group."),
});

export function SendBulkSmsForm() {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  
  const { addData: addReport } = useFirestoreCollection<Report>("reports");
  const { data: groups, loading: groupsLoading } = useFirestoreCollection<Group>("groups");
  const { data: members, loading: membersLoading } = useFirestoreCollection<Member>("members");

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      message: "",
      groupId: "",
    },
  });

  const messageValue = form.watch("message");

  function handleEmojiClick(emojiData: EmojiClickData) {
    form.setValue("message", form.getValues("message") + emojiData.emoji);
  }

  async function onSubmit(values: z.infer<typeof formSchema>) {
    const selectedGroup = groups.find(g => g.id === values.groupId);
    const groupMemberNumbers = selectedGroup?.memberIds.map(id => members.find(m => m.id === id)?.phone).filter((p): p is string => !!p) || [];
    
    if (groupMemberNumbers.length === 0) {
        toast({ variant: "destructive", title: "No Recipients", description: "The selected group has no members with phone numbers." });
        return;
    }

    if (groupMemberNumbers.length > 100) {
      toast({
        variant: "destructive",
        title: "Limit Exceeded",
        description: "You can only send to a maximum of 100 numbers at a time in this version.",
      });
      return;
    }

    setIsLoading(true);
    
    try {
      const results = await sendHubtelSms(groupMemberNumbers, values.message);

      const successfulSends = results.filter(r => r.success).length;
      const failedSends = results.length - successfulSends;

      const newReport: Omit<Report, 'id' | 'createdAt'> = {
        date: Timestamp.now(),
        type: 'Bulk',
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

  if (groupsLoading || membersLoading) {
      return <p>Loading data...</p>
  }
  
  const groupOptions = groups.map(group => ({
      value: group.id!,
      label: `${group.name} (${group.memberIds.length} members)`
  }));

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <FormField
            control={form.control}
            name="groupId"
            render={({ field }) => (
                <FormItem className="flex flex-col">
                    <FormLabel>Contact Group</FormLabel>
                    <Combobox
                        options={groupOptions}
                        value={field.value}
                        onChange={field.onChange}
                        placeholder="Select a group..."
                        searchPlaceholder="Search for a group..."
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
          Send Message to Group
        </Button>
      </form>
    </FormProvider>
  );
}
