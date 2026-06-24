"use client";

import { useDropzone } from 'react-dropzone';
import { useCallback, useState } from 'react';
import { Upload, Database, FileText, File, Calendar, Trash2 } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { uploadPdf, getKnowledgeBases } from '@/services/upload';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function KnowledgeBase() {
  const queryClient = useQueryClient();
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);

  const { data: databases, isLoading } = useQuery({
    queryKey: ['kb'],
    queryFn: getKnowledgeBases,
  });

  const uploadMutation = useMutation({
    mutationFn: uploadPdf,
    onMutate: () => setUploadProgress('Uploading...'),
    onSuccess: (data) => {
      setUploadProgress(`Indexed! Added ${data.chunks_created} chunks.`);
      setTimeout(() => setUploadProgress(null), 3000);
      queryClient.invalidateQueries({ queryKey: ['kb'] });
    },
    onError: (err) => {
      setUploadProgress(`Error: ${err.message}`);
      setTimeout(() => setUploadProgress(null), 5000);
    }
  });

  const onDrop = useCallback((acceptedFiles: File[]) => {
    // Only support the first PDF for now since the backend doesn't support batch well yet
    const pdf = acceptedFiles.find(f => f.name.toLowerCase().endsWith('.pdf'));
    if (pdf) {
      uploadMutation.mutate(pdf);
    } else {
      setUploadProgress("Error: Please upload a valid PDF file.");
      setTimeout(() => setUploadProgress(null), 3000);
    }
  }, [uploadMutation]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, accept: { 'application/pdf': ['.pdf'] } });

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8 animate-in fade-in">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-heading font-bold">Knowledge Base</h1>
          <p className="text-muted-foreground mt-1">Manage your centralized document collections for AI retrieval.</p>
        </div>
        <Button className="bg-accent hover:bg-accent/90" size="lg">Create Collection</Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
         <Card className="shadow-sm">
            <CardHeader className="pb-2">
              <CardDescription>Total Files (CD)</CardDescription>
              <CardTitle className="text-3xl">{databases?.length || 0}</CardTitle>
            </CardHeader>
         </Card>
         <Card className="shadow-sm">
            <CardHeader className="pb-2">
              <CardDescription>Total Collections</CardDescription>
              <CardTitle className="text-3xl text-accent">1</CardTitle>
            </CardHeader>
         </Card>
         <Card className="shadow-sm">
            <CardHeader className="pb-2">
              <CardDescription>Vector Embeddings</CardDescription>
              <CardTitle className="text-3xl">
                {((databases?.reduce((acc, db) => acc + db.vectors, 0) || 0) / 1000).toFixed(1)}K
              </CardTitle>
            </CardHeader>
         </Card>
         <Card className="shadow-sm">
            <CardHeader className="pb-2">
              <CardDescription>Last Indexed</CardDescription>
              <CardTitle className="text-xl mt-1">Recently</CardTitle>
            </CardHeader>
         </Card>
      </div>

      {/* Upload Zone */}
      <Card 
        {...getRootProps()} 
        className={`border-2 border-dashed bg-muted/20 cursor-pointer transition-colors shadow-sm
          ${isDragActive ? 'border-accent bg-accent/5' : 'border-border hover:border-accent hover:bg-muted/40'}
        `}
      >
        <CardContent className="flex flex-col items-center justify-center py-16 text-center">
          <input {...getInputProps()} />
          <div className="w-16 h-16 bg-background border border-border shadow-sm rounded-full flex items-center justify-center mb-4">
            <Upload className={`w-8 h-8 ${isDragActive || uploadMutation.isPending ? 'text-accent animate-pulse' : 'text-muted-foreground'}`} />
          </div>
          <h3 className="text-lg font-semibold mb-2">
            {uploadProgress ? uploadProgress : 'Click or drag PDF files here'}
          </h3>
          <p className="text-sm text-muted-foreground">Maximum file size 50MB. (Currently strictly supporting PDF)</p>
        </CardContent>
      </Card>

      <div>
        <h2 className="text-xl font-heading font-bold mb-4">Your Knowledge Collections</h2>
        {isLoading ? (
          <div className="flex items-center gap-2 text-muted-foreground"><Database className="animate-spin w-4 h-4"/> Loading...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {databases?.map((db) => (
              <Card key={db.id} className="hover:border-accent transition-colors shadow-sm relative group cursor-pointer">
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start">
                    <div className="p-2 bg-accent/10 rounded-lg">
                      <Database className="w-5 h-5 text-accent" />
                    </div>
                    <Badge variant="secondary" className="bg-green-500/10 text-green-500 border-green-500/20">Ready</Badge>
                  </div>
                  <CardTitle className="mt-4">{db.title}</CardTitle>
                  <CardDescription>{db.description}</CardDescription>
                </CardHeader>
                <CardContent className="pb-2">
                   <div className="flex flex-col gap-2 text-xs text-muted-foreground">
                      <div className="flex items-center gap-2"><FileText className="w-3.5 h-3.5"/> {(db.vectors / 1000).toFixed(1)}k Chunks</div>
                      <div className="flex items-center gap-2"><Calendar className="w-3.5 h-3.5"/> Indexed {db.lastIndexed}</div>
                   </div>
                </CardContent>
                <CardFooter className="pt-2">
                   <Button variant="ghost" size="sm" className="w-full text-xs hover:bg-accent/10 hover:text-accent">Manage Documents</Button>
                </CardFooter>
              </Card>
            ))}

            <Card className="border-dashed bg-transparent hover:border-accent hover:bg-muted/20 transition-colors shadow-sm cursor-pointer flex flex-col items-center justify-center text-center p-6 h-[220px]">
               <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center mb-3 text-muted-foreground"><Plus className="w-5 h-5"/></div>
               <h3 className="font-semibold text-sm">Create New Collection</h3>
            </Card>
          </div>
        )}
      </div>

    </div>
  );
}

// Ensure Plus is imported if not above
import { Plus } from "lucide-react";
