import React from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useAuth } from "@/hooks/useAuth";
import { Menu, X, LogOut, Settings } from "lucide-react";
import { useState } from "react";

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const router = useRouter();
  const { user, logout, isAuthenticated } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  if (!isAuthenticated) {
    return <>{children}</>;
  }

  const navItems = [
    { label: "Dashboard", href: "/dashboard", icon: "📊" },
    { label: "Tenants", href: "/tenants", icon: "🏢" },
    { label: "Subscriptions", href: "/subscriptions", icon: "💳" },
    { label: "Products", href: "/products", icon: "📦" },
    { label: "Content", href: "/content", icon: "📝" },
    { label: "Demos", href: "/demos", icon: "🎮" },
    { label: "Health", href: "/health", icon: "❤️" },
    { label: "Integrations", href: "/integrations", icon: "🔗" },
    { label: "Audit Logs", href: "/audit", icon: "📋" },
  ];

  const isActive = (href: string) => router.pathname === href;

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <aside
        className={`${
          sidebarOpen ? "w-64" : "w-20"
        } bg-qcc-blue-900 text-white transition-all duration-300`}
      >
        <div className="flex items-center justify-between p-4 border-b border-qcc-blue-800">
          {sidebarOpen && <h1 className="text-xl font-bold">QCC Admin</h1>}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-1 hover:bg-qcc-blue-800 rounded"
          >
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        <nav className="p-4 space-y-2">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-4 py-2 rounded transition-colors ${
                isActive(item.href)
                  ? "bg-qcc-blue-700 text-white"
                  : "text-qcc-blue-200 hover:bg-qcc-blue-800"
              }`}
            >
              <span className="text-lg">{item.icon}</span>
              {sidebarOpen && <span>{item.label}</span>}
            </Link>
          ))}
        </nav>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <header className="bg-white border-b border-gray-200 shadow-sm">
          <div className="px-8 py-4 flex items-center justify-between">
            <h2 className="text-2xl font-semibold text-gray-900">
              {router.route.split("/")[1] &&
                router.route.split("/")[1].charAt(0).toUpperCase() +
                  router.route.split("/")[1].slice(1)}
            </h2>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="text-sm">
                  <div className="font-medium text-gray-900">{user?.name}</div>
                  <div className="text-gray-500 text-xs">{user?.email}</div>
                </div>
              </div>

              <button
                onClick={() => router.push("/settings")}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <Settings size={20} className="text-gray-600" />
              </button>

              <button
                onClick={logout}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <LogOut size={20} className="text-gray-600" />
              </button>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-auto">
          <div className="p-8">{children}</div>
        </main>
      </div>
    </div>
  );
}
