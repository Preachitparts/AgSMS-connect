import { LetterClient } from "@/components/dashboard/letter-client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function LetterPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Document Center</h1>
        <p className="text-muted-foreground">
          Create, manage, and download your documents and reports.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Saved Documents</CardTitle>
          <CardDescription>
            Here are all the documents you have created. You can edit, delete, or download them.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <LetterClient />
        </CardContent>
      </Card>
    </div>
  );
}
