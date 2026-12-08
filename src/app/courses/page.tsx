import { requireUser } from "@/lib/auth";
import { loadCourses } from "@/lib/courses";
import { FestiveHeader, HeroTitle } from "@/components/festive";
import { ShoppingList } from "@/components/shopping-list";

export const metadata = { title: "Ma hotte" };

export default async function Courses() {
  const user = await requireUser("/courses");
  const data = await loadCourses(user.id);

  return (
    <div className="min-h-screen bg-creme">
      <FestiveHeader user={user} current="courses" compact>
        <HeroTitle size={64}>Ma hotte</HeroTitle>
      </FestiveHeader>
      <main className="mx-auto flex max-w-[720px] flex-col gap-5 px-4 pt-5 pb-24 sm:px-6">
        <ShoppingList initial={data} />
      </main>
    </div>
  );
}
