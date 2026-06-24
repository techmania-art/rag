"use client";

import { useState, useRef, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { format } from "date-fns";
import { Send, Search, Sparkles, Copy, ThumbsUp, ThumbsDown, Check, ExternalLink, Paperclip, Database } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { askQuestion } from "@/services/chat";
import { ChatResponse, SourceDocument } from "@/services/types";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

import { PrismLight as SyntaxHighlighter } from 'react-syntax-highlighter';
import tsx from 'react-syntax-highlighter/dist/cjs/languages/prism/tsx';
import python from 'react-syntax-highlighter/dist/cjs/languages/prism/python';
import bash from 'react-syntax-highlighter/dist/cjs/languages/prism/bash';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/cjs/styles/prism';

SyntaxHighlighter.registerLanguage('tsx', tsx);
SyntaxHighlighter.registerLanguage('python', python);
SyntaxHighlighter.registerLanguage('bash', bash);

interface Message {
  id: string;
  role: "user" | "ai";
  content: string;
  sources?: SourceDocument[];
  timestamp: Date;
  isStreaming?: boolean;
}

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const endOfMessagesRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to bottom
  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const askMutation = useMutation({
    mutationFn: (text: string) => askQuestion(text),
    onSuccess: (data, variables) => {
      setMessages((prev) => 
        prev.map(m => m.id === "temp-ai" ? {
          ...m,
          id: Date.now().toString(),
          content: data.answer,
          sources: data.sources,
          isStreaming: false
        } : m)
      );
    },
    onError: (error) => {
      setMessages((prev) => 
        prev.map(m => m.id === "temp-ai" ? {
          ...m,
          id: Date.now().toString(),
          content: `⚠️ **Error:** ${error.message}. The backend API might be offline.`,
          isStreaming: false
        } : m)
      );
    }
  });

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || askMutation.isPending) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input.trim(),
      timestamp: new Date()
    };

    const tempAiMessage: Message = {
      id: "temp-ai",
      role: "ai",
      content: "",
      timestamp: new Date(),
      isStreaming: true
    };

    setMessages(prev => [...prev, userMessage, tempAiMessage]);
    askMutation.mutate(input.trim());
    setInput("");
    
    // reset textarea height
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = `${Math.min(e.target.scrollHeight, 200)}px`;
  };

  const quickPrompts = [
    "What is Retrieval-Augmented Generation?",
    "Explain vector databases like I'm 5.",
    "Show me an example use case.",
  ];

  return (
    <div className="flex flex-col h-full max-w-4xl mx-auto w-full relative">
      {messages.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center animate-in fade-in slide-in-from-bottom-8 duration-500">
          <div className="w-20 h-20 bg-accent/10 rounded-full flex items-center justify-center mb-6">
            <span className="text-4xl shadow-accent/50 animate-bounce">🤖</span>
          </div>
          <h1 className="text-3xl font-heading font-bold mb-2">Hi, Jane!</h1>
          <h2 className="text-4xl font-heading font-extrabold mb-4 pb-2 bg-gradient-to-r from-accent to-cyan-400 text-transparent bg-clip-text">
            Ask anything.<br/>Get accurate answers.
          </h2>
          <p className="text-muted-foreground mb-8 max-w-md">Your robust AI assistant powered by Retrieval-Augmented Generation.</p>
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full max-w-2xl mb-12">
            <div className="bg-card border border-border p-4 rounded-xl text-left shadow-sm">
              <div className="w-8 h-8 rounded-full bg-blue-500/10 text-blue-500 flex items-center justify-center mb-2">✅</div>
              <h3 className="font-semibold text-sm">Accurate</h3>
              <p className="text-xs text-muted-foreground mt-1">Answers backed by your secure data.</p>
            </div>
            <div className="bg-card border border-border p-4 rounded-xl text-left shadow-sm">
              <div className="w-8 h-8 rounded-full bg-accent/10 text-accent flex items-center justify-center mb-2">🔗</div>
              <h3 className="font-semibold text-sm">Reliable</h3>
              <p className="text-xs text-muted-foreground mt-1">Citations directly pinpoint the source.</p>
            </div>
            <div className="bg-card border border-border p-4 rounded-xl text-left shadow-sm">
              <div className="w-8 h-8 rounded-full bg-cyan-500/10 text-cyan-500 flex items-center justify-center mb-2">🧠</div>
              <h3 className="font-semibold text-sm">Smart</h3>
              <p className="text-xs text-muted-foreground mt-1">Understands context perfectly.</p>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto px-4 py-8 space-y-8 scroll-smooth">
          {messages.map((msg) => (
            <div key={msg.id} className={`flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
              <div className={`w-8 h-8 shrink-0 rounded-full flex items-center justify-center text-sm font-bold shadow-sm ${msg.role === 'user' ? 'bg-gradient-to-tr from-accent to-cyan-400 text-white' : 'bg-card border border-border text-foreground'}`}>
                {msg.role === 'user' ? 'JD' : '🤖'}
              </div>
              
              <div className={`flex flex-col max-w-[85%] ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                <div className={`text-xs text-muted-foreground mb-1 flex items-center gap-2`}>
                  {msg.role === 'user' ? 'You' : 'RAG Assistant'}
                  <span className="opacity-50">•</span>
                  <span>{format(msg.timestamp, 'p')}</span>
                </div>
                
                <div className={`rounded-2xl px-5 py-3.5 prose prose-sm dark:prose-invert max-w-none shadow-sm ${
                  msg.role === 'user' 
                    ? 'bg-accent text-white prose-p:text-white prose-a:text-white prose-strong:text-white rounded-tr-sm' 
                    : 'bg-card border border-border rounded-tl-sm'
                }`}>
                  {msg.isStreaming ? (
                    <div className="flex items-center gap-1 h-5">
                      <span className="w-2 h-2 rounded-full bg-accent animate-bounce" />
                      <span className="w-2 h-2 rounded-full bg-accent animate-bounce delay-150" />
                      <span className="w-2 h-2 rounded-full bg-accent animate-bounce delay-300" />
                    </div>
                  ) : (
                    <ReactMarkdown 
                      remarkPlugins={[remarkGfm]}
                      components={{
                        code({node, inline, className, children, ...props}: any) {
                          const match = /language-(\w+)/.exec(className || '')
                          return !inline && match ? (
                            <SyntaxHighlighter
                              style={vscDarkPlus}
                              language={match[1]}
                              PreTag="div"
                              className="rounded-md border border-border my-2"
                              {...props}
                            >
                              {String(children).replace(/\n$/, '')}
                            </SyntaxHighlighter>
                          ) : (
                            <code className="bg-muted px-1.5 py-0.5 rounded text-[13px]" {...props}>
                              {children}
                            </code>
                          )
                        }
                      }}
                    >
                      {msg.content}
                    </ReactMarkdown>
                  )}
                </div>

                {msg.role === 'ai' && !msg.isStreaming && msg.sources && msg.sources.length > 0 && (
                  <div className="mt-3 w-full bg-card border border-border rounded-lg p-3 text-sm">
                    <div className="flex items-center gap-2 font-semibold mb-2">
                       <Database className="w-4 h-4 text-accent" />
                       Sources ({msg.sources.length})
                    </div>
                    <div className="space-y-2">
                      {msg.sources.map((s, idx) => (
                        <a key={idx} href="#" className="flex items-center gap-2 p-2 hover:bg-muted/50 rounded-md border border-transparent hover:border-border transition-colors group">
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-xs truncate flex justify-between">
                               <span>Source Document</span>
                               <span className="text-muted-foreground font-mono">{(s.score! * 100).toFixed(1)}%</span>
                            </div>
                            <div className="text-[11px] text-muted-foreground">Page {s.page}</div>
                          </div>
                          <ExternalLink className="w-3 h-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
                
                {msg.role === 'ai' && !msg.isStreaming && (
                  <div className="flex items-center gap-1 mt-2 text-muted-foreground">
                    <button className="p-1 hover:bg-muted rounded text-xs flex items-center gap-1 transition-colors"><Copy className="w-3.5 h-3.5"/> Copy</button>
                    <button className="p-1 hover:bg-muted rounded text-xs flex items-center gap-1 transition-colors ml-2"><ThumbsUp className="w-3.5 h-3.5"/></button>
                    <button className="p-1 hover:bg-muted rounded text-xs flex items-center gap-1 transition-colors"><ThumbsDown className="w-3.5 h-3.5"/></button>
                  </div>
                )}
              </div>
            </div>
          ))}
          <div ref={endOfMessagesRef} className="h-4" />
        </div>
      )}

      <div className="p-4 bg-background/80 backdrop-blur-md border-t border-border mt-auto">
        <div className="max-w-3xl mx-auto">
          {messages.length === 0 && (
            <div className="flex gap-2 mb-3 overflow-x-auto pb-2 scrollbar-hide">
              {quickPrompts.map((p) => (
                <button 
                  key={p} 
                  onClick={() => { setInput(p); setTimeout(() => handleSubmit(), 50); }}
                  className="whitespace-nowrap px-3 py-1.5 bg-muted hover:bg-accent/10 hover:text-accent border border-border rounded-full text-xs font-medium transition-colors"
                >
                  {p}
                </button>
              ))}
            </div>
          )}

          <div className="relative flex items-end gap-2 bg-card border border-border rounded-2xl shadow-sm focus-within:border-accent focus-within:ring-1 focus-within:ring-accent transition-all p-1.5 pl-3">
            <button className="p-2 hover:bg-muted rounded-full text-muted-foreground transition-colors mb-0.5 shrink-0">
              <Paperclip className="w-5 h-5" />
            </button>
            <Textarea
              ref={textareaRef}
              value={input}
              onChange={handleInput}
              onKeyDown={handleKeyDown}
              placeholder="Ask anything about your documents..."
              className="min-h-[44px] max-h-[200px] border-0 focus-visible:ring-0 px-0 py-3 resize-none bg-transparent"
              rows={1}
            />
            <Button 
              size="icon" 
              onClick={handleSubmit} 
              disabled={!input.trim() || askMutation.isPending}
              className="rounded-full bg-accent hover:bg-accent/90 mb-0.5 shrink-0 h-10 w-10"
            >
              <Send className="w-4 h-4 ml-0.5" />
            </Button>
          </div>
          <div className="text-center mt-2">
            <span className="text-[10px] text-muted-foreground">RAG Assistant can make mistakes. Always verify important information.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
