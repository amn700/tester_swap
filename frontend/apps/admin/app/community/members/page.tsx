import { AdminPageLayout } from "@/components/admin-page-layout"
import { MembersDirectory } from "./members-directory"

export default function MembersPage() {
  return (
    <AdminPageLayout>
      <MembersDirectory />
    </AdminPageLayout>
  )
}
