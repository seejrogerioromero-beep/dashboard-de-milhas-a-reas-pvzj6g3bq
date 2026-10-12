import { Outlet, Link, useLocation } from 'react-router-dom'
import { useAuth } from '@/hooks/use-auth'
import {
  Plane,
  LayoutDashboard,
  List,
  Settings,
  LogOut,
  User as UserIcon,
  Calculator,
} from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  SidebarProvider,
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarHeader,
  SidebarFooter,
  SidebarTrigger,
} from '@/components/ui/sidebar'

export default function Layout() {
  const { user, signOut } = useAuth()
  const location = useLocation()

  const isCurrent = (path: string) => location.pathname === path

  return (
    <SidebarProvider>
      <div className="flex h-screen w-full overflow-hidden bg-background font-sans">
        <Sidebar className="border-r">
          <SidebarHeader className="p-4 flex items-center justify-center border-b border-sidebar-border/60 bg-gradient-to-b from-sky-500/10 via-transparent to-transparent">
            <Link
              to="/"
              className="flex items-center gap-2.5 font-bold text-lg text-foreground hover:opacity-90 transition-opacity"
            >
              <div className="rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-sky-500 p-2 text-white shadow-md shadow-blue-500/20">
                <Plane className="w-5 h-5" />
              </div>
              <div className="flex flex-col">
                <span className="text-base font-extrabold tracking-tight bg-gradient-to-r from-blue-700 via-indigo-700 to-sky-600 dark:from-blue-400 dark:via-indigo-300 dark:to-sky-400 bg-clip-text text-transparent">
                  Controle Milhas
                </span>
                <span className="text-[10px] text-muted-foreground -mt-0.5 font-normal tracking-normal">
                  Gestão Estratégica
                </span>
              </div>
            </Link>
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={isCurrent('/')}>
                    <Link to="/">
                      <LayoutDashboard className="mr-2" /> Dashboard
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={isCurrent('/transactions')}>
                    <Link to="/transactions">
                      <List className="mr-2" /> Movimentações
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={isCurrent('/simulator')}>
                    <Link to="/simulator">
                      <Calculator className="mr-2" /> Simulador (Milhas x R$)
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={isCurrent('/settings')}>
                    <Link to="/settings">
                      <Settings className="mr-2" /> Configurações
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter className="p-4 border-t">
            {user && (
              <div className="flex items-center gap-3 w-full">
                <Avatar className="h-9 w-9 border border-border">
                  <AvatarImage src={user.avatar} />
                  <AvatarFallback>
                    <UserIcon className="w-4 h-4 text-muted-foreground" />
                  </AvatarFallback>
                </Avatar>
                <div className="flex flex-col flex-1 truncate">
                  <span className="text-sm font-medium leading-none">{user.name || 'Usuário'}</span>
                  <span className="text-xs text-muted-foreground truncate mt-1">{user.email}</span>
                </div>
                <button
                  onClick={signOut}
                  className="p-2 text-muted-foreground hover:text-foreground hover:bg-secondary rounded-md transition-colors"
                  title="Sair"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            )}
          </SidebarFooter>
        </Sidebar>

        <main className="flex-1 flex flex-col h-full overflow-y-auto">
          <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background/95 px-4 md:px-6 backdrop-blur supports-[backdrop-filter]:bg-background/80 shadow-sm shadow-slate-100 dark:shadow-none">
            <div className="flex items-center gap-3">
              <SidebarTrigger />
              <div className="h-4 w-px bg-border hidden sm:block" />
              <h2 className="font-semibold text-sm sm:text-base text-foreground tracking-tight flex items-center gap-2">
                <span>Dashboard de Milhas & Pontos</span>
              </h2>
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-medium text-[11px] border border-emerald-500/20">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Sincronizado
              </span>
            </div>
          </header>
          <div className="flex-1 p-4 md:p-6 lg:p-8 w-full max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </SidebarProvider>
  )
}
