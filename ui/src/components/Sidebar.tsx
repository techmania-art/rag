"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageSquare, Library, Database, BarChart2, Settings, Plus, ChevronLeft } from "lucide-react";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";

export function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  const navItems = [
    { name: "Chats", href: "/", icon: MessageSquare },
    { name: "Knowledge Base", href: "/knowledge", icon: Library },
    { name: "Sources", href: "/sources", icon: Database },
    { name: "Analytics", href: "/analytics", icon: BarChart2 },
    { name: "Settings", href: "/settings", icon: Settings },
  ];

  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 80 : 260 }}
      className="bg-card border-r border-border h-screen flex flex-col transition-all duration-300 relative z-20"
    >
      <div className="p-4 flex items-center justify-between">
        <AnimatePresence>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              className="flex items-center gap-2 font-bold text-lg"
            >
              <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center text-white">
                🤖
              </div>
              <span>RAG Chatbot</span>
            </motion.div>
          )}
        </AnimatePresence>
        
        <button 
          onClick={() => setCollapsed(!collapsed)}
          className={`p-1.5 hover:bg-muted rounded-md text-muted-foreground ${collapsed ? 'mx-auto' : ''}`}
        >
          <ChevronLeft className={`w-5 h-5 transition-transform ${collapsed ? 'rotate-180' : ''}`} />
        </button>
      </div>

      <div className="px-4 py-2">
        <Button className={`w-full bg-accent hover:bg-accent/90 text-white shadow-lg ${collapsed ? 'px-0' : ''}`}>
          <Plus className={collapsed ? '' : 'mr-2'} />
          {!collapsed && <span>New Chat</span>}
        </Button>
      </div>

      <nav className="flex-1 mt-4 px-2 space-y-1">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link key={item.name} href={item.href}>
              <div
                className={`flex items-center px-3 py-2.5 my-1 rounded-lg transition-colors cursor-pointer ${
                  isActive 
                    ? "bg-accent/10 text-accent font-medium shadow-sm" 
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                } ${collapsed ? 'justify-center' : ''}`}
              >
                <item.icon className={`w-5 h-5 ${isActive ? "text-accent" : ""} ${collapsed ? '' : 'mr-3'}`} />
                {!collapsed && <span>{item.name}</span>}
              </div>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 mt-auto border-t border-border">
        <div className={`p-3 bg-muted rounded-xl ${collapsed ? 'text-center' : ''}`}>
          {!collapsed ? (
             <>
              <div className="text-xs font-semibold mb-1 text-muted-foreground">Your Usage</div>
              <div className="text-xs font-medium mb-2">Messages 320 / 1000</div>
              <div className="h-1.5 w-full bg-border rounded-full overflow-hidden mb-3">
                <div className="h-full bg-accent w-[32%]" />
              </div>
              <Button size="sm" variant="outline" className="w-full text-xs h-7 border-accent text-accent">Upgrade Plan</Button>
             </>
          ) : (
            <div className="text-xs font-bold text-accent">PRO</div>
          )}
        </div>
      </div>
    </motion.aside>
  );
}
