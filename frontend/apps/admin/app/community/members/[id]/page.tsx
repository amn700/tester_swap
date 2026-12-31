import { AdminPageLayout } from "@/components/admin-page-layout"
import { MemberProfile } from "./member-profile"

export default async function MemberDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return (
    <AdminPageLayout>
      <MemberProfile memberId={id} />
    </AdminPageLayout>
  )
}
