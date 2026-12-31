import { ChalkboardIcon, Icon, PhoneIcon } from "@phosphor-icons/react"

type LabNavigationItemType = {
  label: string
  href: string
  icon: Icon
}

const LabNavigationItems: LabNavigationItemType[] = [
  {
    label: "Call",
    href: "/lab/video",
    icon: PhoneIcon,
  },
  {
    label: "Whiteboard",
    href: "/lab/whiteboard",
    icon: ChalkboardIcon,
  },
]

function currentTab(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`)
}

export { type LabNavigationItemType, LabNavigationItems, currentTab }
