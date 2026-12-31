import { AdminPageLayout } from "@/components/admin-page-layout"
import { CategoryDirectory } from "./_components/category-directory"

export default function CategoriesPage() {
  return (
    <AdminPageLayout>
      <CategoryDirectory />
    </AdminPageLayout>
  )
}
