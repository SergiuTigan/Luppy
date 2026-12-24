'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { PawPrint, Baby, Settings, LogOut, ChevronUp } from 'lucide-react';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useAuth, usePermissions } from '@/contexts/auth-context';
import { APP_NAME, APP_LOGO_LETTER } from '@/lib/config';

// Dobby Pet navigation. `subject` gates visibility through usePermissions — set it
// to 'all' for items everyone can see (Dobby Pet's Person role — owner/breeder/vet
// — isn't the same as the template's RBAC User.role, so all Dobby Pet nav is
// visible to any signed-in account; pages themselves render per-persona).
const navItems = [
  { href: '/', label: 'Animalele mele', icon: PawPrint, subject: 'all' as const },
  { href: '/litters', label: 'Litere', icon: Baby, subject: 'all' as const },
  { href: '/settings', label: 'Setări', icon: Settings, subject: 'all' as const },
];

export function AppSidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { can } = usePermissions();

  const visibleItems = navItems.filter(
    (item) => item.subject === 'all' || can('read', item.subject),
  );

  const initials = user
    ? `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}`.toUpperCase() || '?'
    : '?';

  return (
    <Sidebar>
      <SidebarHeader className="border-b px-4 py-3">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">
            {APP_LOGO_LETTER}
          </div>
          <span className="text-lg font-semibold">{APP_NAME}</span>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {visibleItems.map((item) => {
                const isActive =
                  item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      isActive={isActive}
                      render={
                        <Link href={item.href} className="flex w-full items-center gap-2">
                          <item.icon className="h-4 w-4" />
                          <span>{item.label}</span>
                        </Link>
                      }
                    />
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t">
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <SidebarMenuButton size="lg" className="w-full">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-primary/10 text-xs text-primary">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex min-w-0 flex-1 flex-col items-start text-left">
                      <span className="w-full truncate text-sm font-medium">
                        {user?.firstName} {user?.lastName}
                      </span>
                      <span className="w-full truncate text-xs text-muted-foreground">
                        {user?.role?.name ?? user?.email ?? ''}
                      </span>
                    </div>
                    <ChevronUp className="ml-auto h-4 w-4" />
                  </SidebarMenuButton>
                }
              />
              <DropdownMenuContent side="top" align="start" className="w-56">
                <DropdownMenuItem onClick={logout} variant="destructive">
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
