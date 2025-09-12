import { LetterClient } from "@/components/dashboard/letter-client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function LetterPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Create Letter</h1>
        <p className="text-muted-foreground">
          Compose documents and reports using a rich text editor.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Document Editor</CardTitle>
          <CardDescription>
            Write your letter below. You can use the toolbar to format your text. Download the final document as a PDF using the button.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <LetterClient />
        </CardContent>
      </Card>
    </div>
  );
}
