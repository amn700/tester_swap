import {
  BookIcon,
  CalendarIcon,
  ChalkboardTeacherIcon,
  ClockCounterClockwiseIcon,
  CompassIcon,
  HouseIcon,
  UsersIcon,
  type Icon,
} from "@phosphor-icons/react"

export type DashboardNavItem = {
  href: string
  label: string
  icon: Icon
}

export const dashboardNavigation: DashboardNavItem[] = [
  {
    href: "/dashboard",
    label: "Home",
    icon: HouseIcon,
  },
  {
    href: "/dashboard/discover",
    label: "Discover",
    icon: CompassIcon,
  },
  {
    href: "/dashboard/lessons",
    label: "My lessons",
    icon: BookIcon,
  },
  {
    href: "/dashboard/calendar",
    label: "Calendar",
    icon: CalendarIcon,
  },
  {
    href: "/dashboard/friends",
    label: "Friends",
    icon: UsersIcon,
  },
  {
    href: "/lab",
    label: "Lab",
    icon: ChalkboardTeacherIcon,
  },
]

export const dashboardFooterNavigation: DashboardNavItem[] = [
  {
    href: "/dashboard/history",
    label: "History",
    icon: ClockCounterClockwiseIcon,
  },
]

export function isCurrentDashboardPage(pathname: string, href: string) {
  if (href === "/dashboard") {
    return pathname === "/dashboard"
  }
  return pathname === href || pathname.startsWith(`${href}/`)
}
