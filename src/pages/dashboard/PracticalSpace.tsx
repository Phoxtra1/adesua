import { UserLayout } from "@/pages/dashboard/UserLayout";
import { PracticalStudio } from "@/components/practical/PracticalStudio";

export default function PracticalSpace() {
  return (
    <UserLayout activeKey="practical-space">
      <div className="max-w-7xl mx-auto space-y-4">
        <PracticalStudio />
      </div>
    </UserLayout>
  );
}
