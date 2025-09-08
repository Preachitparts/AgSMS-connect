
"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { Loader2, AlertCircle } from "lucide-react";

import { useLocalStorage } from "@/hooks/use-local-storage";
import type { Report, HubtelSettings, Group, Member } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import Link from "next/link";

const formSchema = z.object({
  message: z.string().min(1, "Message cannot be empty.").max(160, "Message cannot exceed 160 characters."),
  singleNumber: z.string().optional(),
  manualNumbers: z.string().optional(),
  groupId: z.string().optional(),
});

type SendMode = "single" | "bulk" | "manual";

export function SendSmsForm() {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [sendMode, setSendMode] = useState<SendMode>("single");
  const [reports, setReports] = useLocalStorage<Report[]>("sms-reports", []);
  const [settings] = useLocalStorage<HubtelSettings>("hubtel-settings", { clientId: '', clientSecret: '', senderId: '' });
  const [groups] = useLocalStorage<Group[]>("sms-groups", []);
  const [members] = useLocalStorage<Member[]>("sms-members", []);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      message: "",
      singleNumber: "",
      manualNumbers: "",
      groupId: "",
    },
  });

  const messageValue = form.watch("message");

  const isConfigured = settings.clientId && settings.clientSecret && settings.senderId;

  function onSubmit(values: z.infer<typeof formSchema>) {
    let recipientsCount = 0;
    let reportType: 'Single' | 'Bulk' | 'Manual' = 'Single';

    if (sendMode === "single") {
        if (!values.singleNumber || !/^\+?[1-9]\d{1,14}$/.test(values.singleNumber)) {
            form.setError("singleNumber", { type: "manual", message: "Please select a valid member." });
            return;
        }
        recipientsCount = 1;
        reportType = 'Single';
    } else if (sendMode === 'manual') {
        if (!values.manualNumbers) {
            form.setError("manualNumbers", { type: "manual", message: "Please enter phone numbers." });
            return;
        }
        const numbers = values.manualNumbers.split(',').map(n => n.trim()).filter(n => n);
        if (numbers.length === 0 || numbers.some(n => !/^\+?[1-9]\d{1,14}$/.test(n))) {
            form.setError("manualNumbers", { type: "manual", message: "Please enter valid, comma-separated phone numbers." });
            return;
        }
        recipientsCount = numbers.length;
        reportType = 'Manual';
    } else if (sendMode === 'bulk') {
        if (!values.groupId) {
            form.setError("groupId", { type: "manual", message: "Please select a contact group." });
            return;
        }
        const selectedGroup = groups.find(g => g.id === values.groupId);
        recipientsCount = selectedGroup?.memberIds.length || 0;
        reportType = 'Bulk';
    }

    if (recipientsCount > 100) {
      toast({
        variant: "destructive",
        title: "Limit Exceeded",
        description: "You can only send to a maximum of 100 numbers at a time in this version.",
      });
      return;
    }

    setIsLoading(true);
    // Mock API call
    setTimeout(() => {
      const newReport: Report = {
        id: new Date().toISOString(),
        date: new Date().toISOString(),
        type: reportType,
        recipientsCount,
        message: values.message,
        status: "Sent",
      };
      setReports([newReport, ...reports]);

      toast({
        title: "Message Sent!",
        description: `${recipientsCount} message(s) have been queued for delivery.`,
      });
      form.reset();
      setIsLoading(false);
    }, 1500);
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
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <Tabs defaultValue="single" onValueChange={(value) => setSendMode(value as SendMode)}>
          <TabsList>
            <TabsTrigger value="single">Single SMS</TabsTrigger>
            <TabsTrigger value="bulk">Bulk SMS</TabsTrigger>
            <TabsTrigger value="manual">Manual Input</TabsTrigger>
          </TabsList>
          <div className="pt-6">
            <TabsContent value="single">
              <FormField
                control={form.control}
                name="singleNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Select Member</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a member to send to" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {members.map((member) => (
                            <SelectItem key={member.id} value={member.phone}>
                              {`${member.firstName} ${member.lastName} (${member.phone})`}
                            </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </TabsContent>
            <TabsContent value="bulk">
              <FormField
                control={form.control}
                name="groupId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Contact Group</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a group to send to" />
                        </Trigger>
                      </FormControl>
                      <SelectContent>
                        {groups.map((group) => (
                            <SelectItem key={group.id} value={group.id}>{`${group.name} (${group.memberIds.length} members)`}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </TabsContent>
            <TabsContent value="manual">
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
            </TabsContent>
          </div>
        </Tabs>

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
          Send Message
        </Button>
      </form>
    </Form>
  );
}
