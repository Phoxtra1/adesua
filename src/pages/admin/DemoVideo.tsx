import { AdminLayout } from "./AdminLayout";
import { DemoVideoManager } from "@/components/admin/DemoVideoManager";

export default function AdminDemoVideo() {
  return (
    <AdminLayout activeKey="demo-video">
      <DemoVideoManager />
    </AdminLayout>
  );
}
