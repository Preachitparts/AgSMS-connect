
"use client";

import { useState, useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, FormProvider } from "react-hook-form";
import * as z from "zod";
import { Loader2 } from "lucide-react";

import { useFirestoreDocument } from "@/hooks/use-firestore-collection";
import type { HubtelSettings } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { FormDescription, FormField, FormItem, FormLabel, FormMessage, FormControl } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { useToast } from "@/hooks/use-toast";

const formSchema = z.object({
  clientId: z.string().min(1, "Client ID is required."),
  clientSecret: z.string().min(1, "Client Secret is required."),
  senderId: z.string().min(3, "Sender ID must be at least 3 characters.").max(11, "Sender ID cannot exceed 11 characters."),
});

const SETTINGS_DOC_ID = "hubtel-credentials";

export function SettingsForm() {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const { data: settings, loading, updateData, setData } = useFirestoreDocument<HubtelSettings>("settings", SETTINGS_DOC_ID);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
        clientId: "",
        clientSecret: "",
        senderId: "",
    },
  });

  useEffect(() => {
    if (settings) {
        form.reset(settings);
    }
  }, [settings, form]);
  
  const clientIdValue = form.watch("clientId");

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);
    
    if (settings) {
        await updateData(values);
    } else {
        await setData(values as any);
    }

    toast({
        title: "Settings Saved",
        description: "Your Hubtel API credentials have been updated.",
    });
    setIsLoading(false);
  }
  
  function looksCorrect(value: string) {
      if (!value) return null;
      if (value.length > 5) return <span className="text-green-600">Looks OK</span>;
      return <span className="text-destructive">Seems short</span>;
  }

  if (loading) {
    return <div>Loading settings...</div>;
  }

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <FormField
          control={form.control}
          name="clientId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Client ID</FormLabel>
              <FormControl>
                <PasswordInput placeholder="Enter your Client ID" {...field} />
              </FormControl>
              <FormDescription>
                Your API Client ID from Hubtel. AI check: {looksCorrect(clientIdValue)}
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="clientSecret"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Client Secret</FormLabel>
              <FormControl>
                <PasswordInput placeholder="Enter your Client Secret" {...field} />
              </FormControl>
              <FormDescription>Your API Client Secret from Hubtel.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="senderId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Sender ID</FormLabel>
              <FormControl>
                <Input placeholder="e.g., AgChurch" {...field} />
              </FormControl>
              <FormDescription>
                This is the name that will appear as the sender of the SMS (max 11 characters).
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" disabled={isLoading}>
          {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Save Settings
        </Button>
      </form>
    </FormProvider>
  );
}
