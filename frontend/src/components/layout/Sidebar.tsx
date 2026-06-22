'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutGrid, Map, MessageSquareWarning, TrendingUp, GitBranch,
  Building2, Truck, FileText, Bot, Users, Settings, ChevronRight
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/auth'

const ALL_ROLES = ['citizen', 'field_officer', 'department_head', 'cm_office', 'admin']
const STAFF_ONLY = ['field_officer', 'department_head', 'cm_office', 'admin']
const MANAGEMENT_ONLY = ['department_head', 'cm_office', 'admin']
const CM_ONLY = ['cm_office', 'admin']

const NAV_ITEMS = [
  { label: 'Overview', href: '/overview', icon: LayoutGrid, roles: ALL_ROLES },
  { label: 'Live Delhi Map', href: '/map', icon: Map, roles: ALL_ROLES },
  { label: 'Complaint Center', href: '/complaints', icon: MessageSquareWarning, roles: ALL_ROLES },
  { label: 'Predictive Insights', href: '/predictions', icon: TrendingUp, roles: STAFF_ONLY },
  { label: 'Root Cause Analysis', href: '/root-cause', icon: GitBranch, roles: STAFF_ONLY },
  { label: 'Department Performance', href: '/departments', icon: Building2, roles: MANAGEMENT_ONLY },
  { label: 'Resource Allocation', href: '/resources', icon: Truck, roles: MANAGEMENT_ONLY },
  { label: 'Reports', href: '/reports', icon: FileText, roles: CM_ONLY },
  { label: 'AI Copilot', href: '/copilot', icon: Bot, roles: ALL_ROLES },
  { label: 'Citizen Engagement', href: '/citizens', icon: Users, roles: MANAGEMENT_ONLY },
  { label: 'Settings', href: '/settings', icon: Settings, roles: ALL_ROLES },
]

export function Sidebar() {
  const pathname = usePathname()
  const { user } = useAuthStore()
  const role = user?.role || 'citizen'
  const visibleItems = NAV_ITEMS.filter((item) => item.roles.includes(role))

  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="h-[52px] flex items-center px-4 border-b border-ink-600">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-signal rounded-sm flex items-center justify-center">
            <span className="text-ink font-black text-xs">D</span>
          </div>
          <span className="font-bold text-sm text-ash-800 tracking-tight">DELHIOS</span>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-0.5">
        {visibleItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
          const Icon = item.icon
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn('nav-item', isActive && 'nav-item-active')}
            >
              <Icon size={16} strokeWidth={2} />
              <span className="flex-1">{item.label}</span>
              {isActive && <ChevronRight size={14} />}
            </Link>
          )
        })}
      </nav>

      {/* Footer */}
      <div className="p-3 border-t border-ink-600">
        <div className="flex items-center gap-2 px-2 py-1.5">
          <div className="status-dot-green" />
          <span className="text-2xs text-ash-600 font-medium">All systems operational</span>
        </div>
      </div>
    </aside>
  )
}
