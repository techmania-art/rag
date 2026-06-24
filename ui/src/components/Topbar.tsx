"use client";

import { Bell, Search, Sun, Moon } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { checkBackendStatus } from "@/services/chat";
import { useEffect, useState } from "react";

export function Topbar() {
  const [isDark, setIsDark] = useState(true);

  // Check backend status every 15 seconds
  const { data: status } = useQuery({
    queryKey: ['backend-status'],
    queryFn: checkBackendStatus,
    refetchInterval: 15000,
  });

  useEffect(() => {
    // initialize dark mode from document element
    setIsDark(document.documentElement.classList.contains("dark"));
  }, []);

  const toggleTheme = () => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.remove("dark");
      setIsDark(false);
    } else {
      root.classList.add("dark");
      setIsDark(true);
    }
  };

  return (
    <header className="h-16 border-b border-border bg-background flex items-center justify-between px-6 shrink-0 relative z-10 w-full">
      <div className="flex items-center flex-1 max-w-md relative">
        <Search className="w-4 h-4 absolute left-3 text-muted-foreground" />
        <input 
          type="text" 
          placeholder="Search chats, documents..." 
          className="w-full bg-muted/50 border border-transparent focus:border-accent focus:bg-background rounded-full pl-10 pr-4 py-2text-sm outline-none transition-all placeholder:text-muted-foreground text-sm py-2"
        />
        <div className="absolute right-3 bg-background border border-border text-muted-foreground text-[10px] px-1.5 py-0.5 rounded shadow-sm">
          ⌘K
        </div>
      </div>

      <div className="flex items-center gap-4">
        {/* API Status Badge */}
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-muted/50 border border-border text-xs">
          <span className={`w-2 h-2 rounded-full ${status?.online ? 'bg-green-500' : 'bg-destructive animate-pulse'}`} />
          <span className="text-muted-foreground font-medium">
            {status?.online ? 'API Online' : 'API Offline'}
          </span>
        </div>

        <button onClick={toggleTheme} className="p-2 hover:bg-muted rounded-full transition-colors text-muted-foreground">
          {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>

        <button className="p-2 hover:bg-muted rounded-full transition-colors text-muted-foreground relative">
          <Bell className="w-5 h-5" />
          <span className="absolute top-1.5 right-2 w-2 h-2 bg-destructive rounded-full border-2 border-background" />
        </button>

        <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-accent to-cyan-400 text-white flex items-center justify-center font-bold text-sm cursor-pointer shadow-sm">
          JD
        </div>
      </div>
    </header>
  );
}
