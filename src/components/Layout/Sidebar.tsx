"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  TrendingUp,
  FileText,
  CalendarDays,
  MonitorPlay,
  Settings,
  Youtube,
  PlusCircle,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/criar-video", label: "Criar Vídeo", icon: PlusCircle, destaque: true },
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/tendencias", label: "Tendências", icon: TrendingUp },
  { href: "/estrategia", label: "Estratégia IA", icon: Sparkles },
  { href: "/roteiro", label: "Roteiros", icon: FileText },
  { href: "/calendario", label: "Calendário", icon: CalendarDays },
  { href: "/teleprompter", label: "Teleprompter", icon: MonitorPlay },
  { href: "/configuracoes", label: "Configurações", icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 h-screen w-[240px] bg-gray-900 border-r border-gray-800 flex flex-col">
      <div className="flex items-center gap-2 px-4 py-5 border-b border-gray-800">
        <div className="flex items-center justify-center w-8 h-8 bg-red-600 rounded-lg">
          <Youtube className="w-5 h-5 text-white" />
        </div>
        <span className="font-semibold text-white text-sm">YT Channel System</span>
      </div>

      <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto">
        {navItems.map(({ href, label, icon: Icon, destaque }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                active
                  ? "bg-red-600/20 text-red-400 border border-red-600/30"
                  : destaque
                  ? "bg-red-600 text-white hover:bg-red-700"
                  : "text-gray-400 hover:text-gray-100 hover:bg-gray-800"
              )}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="px-4 py-3 border-t border-gray-800">
        <p className="text-xs text-gray-600">YT Channel System v0.1</p>
      </div>
    </aside>
  );
}
