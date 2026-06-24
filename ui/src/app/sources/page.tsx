"use client";

import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";

export default function SourcesPage() {
  return (
    <div className="p-8 max-w-4xl mx-auto space-y-8 animate-in fade-in">
      <div>
        <h1 className="text-3xl font-heading font-bold">Sources</h1>
        <p className="text-muted-foreground mt-1">Review raw data citations.</p>
      </div>
      
      <Card>
        <CardHeader>
           <CardTitle>Documents</CardTitle>
           <CardDescription>All uploaded files</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
           <div className="p-4 bg-muted/50 rounded-lg text-sm text-muted-foreground">
             Mock sources list.
           </div>
        </CardContent>
      </Card>
    </div>
  )
}
