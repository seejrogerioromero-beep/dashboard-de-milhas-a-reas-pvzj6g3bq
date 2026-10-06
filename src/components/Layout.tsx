import { Outlet, Link, useLocation } from 'react-router-dom'
import { useAuth } from '@/hooks/use-auth'
import { Plane, LayoutDashboard, List, Settings, LogOut, User as UserIcon } from 'lucide-react'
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
          <SidebarHeader className="p-4 flex items-center justify-center">
            <Link
              to="/"
              className="flex items-center gap-2 font-bold text-lg text-primary hover:opacity-80 transition-opacity"
            >
              <div className="rounded-lg bg-primary/10 p-1">
                <Plane className="w-6 h-6" />
              </div>
              <span>Controle Milhas</span>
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
          <header className="sticky top-0 z-10 flex h-14 items-center gap-4 border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            <SidebarTrigger />
            <h2 className="font-semibold text-lg text-foreground tracking-tight">Visão Geral</h2>
          </header>
          <div className="flex-1 p-4 md:p-6 lg:p-8 w-full max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </SidebarProvider>
  )
}
