
"use client";

import { BookCopy } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function BookPartsPage() {
  const bookUrl = "https://drive.google.com/file/d/1uvm_PCNdzZ7vSSNh2D_gSlSovCP5f5H7/preview";

  return (
    <div className="flex flex-col gap-6 h-full">
      <header>
        <h1 className="text-3xl font-bold font-headline tracking-tight flex items-center gap-2 text-primary">
          <BookCopy /> Book Parts
        </h1>
        <p className="text-muted-foreground">
          Reference materials and important texts.
        </p>
      </header>

      <Card className="border-2 flex-1 flex flex-col">
        <CardHeader>
          <CardTitle className="text-primary">Embedded Book</CardTitle>
          <CardDescription>
            This is an embedded version of the reference book.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex-1">
          <iframe
            src={bookUrl}
            className="w-full h-full min-h-[70vh] border rounded-md"
            allow="autoplay"
          ></iframe>
        </CardContent>
      </Card>
    </div>
  );
}
